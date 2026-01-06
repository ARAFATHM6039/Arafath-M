
import { GoogleGenAI, Type, FunctionDeclaration } from '@google/genai';
import { databaseService } from './databaseService';

const MODEL_NAME = 'gemini-3-flash-preview';

// Tool Definitions
const get_all_students: FunctionDeclaration = {
  name: 'get_all_students',
  description: 'Returns a list of all students in the database.',
  parameters: { type: Type.OBJECT, properties: {} }
};

const filter_students: FunctionDeclaration = {
  name: 'filter_students',
  description: 'Filters students based on department, minimum GPA, or enrollment status.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      department: { type: Type.STRING, description: 'Department name (e.g. Computer Science, Business)' },
      minGpa: { type: Type.NUMBER, description: 'Minimum GPA threshold' },
      status: { type: Type.STRING, description: 'Status (Enrolled, Graduated, Suspended)' }
    }
  }
};

const get_analytics: FunctionDeclaration = {
  name: 'get_analytics',
  description: 'Calculates averages for GPA and attendance for the entire database or a specific department.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      department: { type: Type.STRING, description: 'Optional department name' }
    }
  }
};

const get_student_profile: FunctionDeclaration = {
  name: 'get_student_profile',
  description: 'Retrieves full details for a single student by their ID (e.g., STU001).',
  parameters: {
    type: Type.OBJECT,
    properties: {
      studentId: { type: Type.STRING, description: 'The unique student ID' }
    },
    required: ['studentId']
  }
};

const SYSTEM_INSTRUCTION = `You are an intelligent Administrative Assistant for "EduAgent University". 
Your goal is to help staff query student data and perform analytics.
You have access to a database of students. 
When a user asks for data, use the available tools. 
If a query is ambiguous, ask for clarification. 
Always be professional, concise, and helpful. 
You can reason through complex requests before calling tools.
Present data clearly. If listing students, use a markdown table if there are more than 3.`;

export class GeminiAgent {
  async chat(message: string, history: any[] = []) {
    // Create fresh instance to ensure correct API key usage from process.env.API_KEY
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // API Constraint: Conversation MUST start with a 'user' message.
    // Our local state starts with a greeting from the model. 
    // We must filter out that leading model message for the API call to avoid 400 INVALID_ARGUMENT.
    let sanitizedHistory = [...history];
    if (sanitizedHistory.length > 0 && sanitizedHistory[0].role === 'model') {
      sanitizedHistory.shift();
    }

    const contents = [
      ...sanitizedHistory,
      { role: 'user', parts: [{ text: message }] }
    ];

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: [{ functionDeclarations: [get_all_students, filter_students, get_analytics, get_student_profile] }]
      }
    });

    const functionCalls = response.functionCalls;
    
    if (functionCalls && functionCalls.length > 0) {
      const toolResponses: any[] = [];
      
      for (const call of functionCalls) {
        let result: any;
        console.log(`Executing tool: ${call.name}`, call.args);
        
        switch (call.name) {
          case 'get_all_students':
            result = databaseService.getAllStudents();
            break;
          case 'filter_students':
            result = databaseService.filterStudents(call.args as any);
            break;
          case 'get_analytics':
            result = databaseService.calculateStats((call.args as any).department);
            break;
          case 'get_student_profile':
            result = databaseService.getStudentById((call.args as any).studentId);
            break;
          default:
            result = { error: 'Tool not found' };
        }
        
        // Structure must match the expected FunctionResponse format in the SDK
        toolResponses.push({
          functionResponse: {
            id: call.id,
            name: call.name,
            response: { data: result }
          }
        });
      }

      // Final turn: Pass original context + the model's tool calls + the user's tool responses
      const finalResponse = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: [
          ...contents,
          { role: 'model', parts: response.candidates[0].content.parts },
          { role: 'user', parts: toolResponses }
        ],
        config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            // Keep tools in config in case the model needs to chain calls
            tools: [{ functionDeclarations: [get_all_students, filter_students, get_analytics, get_student_profile] }]
        }
      });
      
      return finalResponse.text;
    }

    return response.text;
  }
}
