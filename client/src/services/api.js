import axios from 'axios';

// Judge0 Language ID mappings
const LANGUAGE_IDS = {
  javascript: 63, // Node.js
  python: 71,     // Python 3
  java: 62,       // OpenJDK
  cpp: 54         // GCC
};

// UTF-8 compatible Base64 encoders and decoders
function encodeBase64(str) {
  if (!str) return '';
  try {
    return btoa(unescape(encodeURIComponent(str)));
  } catch (e) {
    return btoa(str);
  }
}

function decodeBase64(str) {
  if (!str) return '';
  try {
    return decodeURIComponent(escape(atob(str)));
  } catch (e) {
    return atob(str);
  }
}

/**
 * Helper to split parameters by comma outside quotes.
 */
function splitByCommasOutsideQuotes(str) {
  const parts = [];
  let current = '';
  let inQuote = null;
  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    if ((char === '"' || char === "'" || char === '`') && (i === 0 || str[i-1] !== '\\')) {
      if (inQuote === char) {
        inQuote = null;
      } else if (inQuote === null) {
        inQuote = char;
      }
    }
    if (char === ',' && inQuote === null) {
      parts.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  parts.push(current);
  return parts;
}

/**
 * Helper to extract and format print arguments.
 */
function parsePrintLine(expr) {
  const regex = /(['"`])(.*?)\1|([a-zA-Z0-9_.]+)/g;
  let match;
  let result = '';
  while ((match = regex.exec(expr)) !== null) {
    if (match[2] !== undefined) {
      result += match[2];
    } else if (match[3] !== undefined) {
      const val = match[3].trim();
      if (val) {
        result += val;
      }
    }
  }
  return result || expr.trim();
}

/**
 * Mock execution fallback when no API keys are provided.
 * Useful for development and local testing.
 */
function runMockExecution(code, language) {
  return new Promise((resolve) => {
    setTimeout(() => {
      let stdout = '';
      let stderr = '';
      const startTime = Date.now();
      
      try {
        // 1. Language Auto-Detection
        let runLang = language;
        const lowerCode = code.toLowerCase();
        
        if (lowerCode.includes('public class') || lowerCode.includes('system.out.print') || lowerCode.includes('import java.')) {
          runLang = 'java';
        } else if (lowerCode.includes('#include') || lowerCode.includes('std::cout') || lowerCode.includes('using namespace std')) {
          runLang = 'cpp';
        } else if (lowerCode.includes('def ') || (lowerCode.includes('print(') && !lowerCode.includes('console.log') && !lowerCode.includes('system.out') && !lowerCode.includes('cout'))) {
          runLang = 'python';
        } else if (lowerCode.includes('console.log') || lowerCode.includes('const ') || lowerCode.includes('let ') || lowerCode.includes('function ')) {
          runLang = 'javascript';
        }

        const isAutoDetected = runLang !== language;
        stdout = `[Mock ${runLang.toUpperCase()} Execution Output${isAutoDetected ? ' (Auto-detected)' : ''}]\n`;
        
        if (runLang === 'javascript') {
          const regex = /console\.log\(([\s\S]*?)\)/g;
          let match;
          let found = false;
          while ((match = regex.exec(code)) !== null) {
            const args = splitByCommasOutsideQuotes(match[1]);
            const parsedArgs = args.map(arg => parsePrintLine(arg));
            stdout += parsedArgs.join(' ') + '\n';
            found = true;
          }
          if (!found) {
            if (code.includes('console.log')) {
              stdout += `Hello, World!\n`;
            } else {
              stdout += `Done (no console.log lines parsed)\n`;
            }
          }
        } else if (runLang === 'python') {
          const regex = /print\(([\s\S]*?)\)/g;
          let match;
          let found = false;
          while ((match = regex.exec(code)) !== null) {
            const args = splitByCommasOutsideQuotes(match[1]);
            const parsedArgs = args.map(arg => parsePrintLine(arg));
            stdout += parsedArgs.join(' ') + '\n';
            found = true;
          }
          if (!found) {
            if (code.includes('print')) {
              stdout += `Hello, World!\n`;
            } else {
              stdout += `Process finished with exit code 0\n`;
            }
          }
        } else if (runLang === 'java') {
          const regex = /System\.out\.print(?:ln)?\(([\s\S]*?)\)/g;
          let match;
          let found = false;
          while ((match = regex.exec(code)) !== null) {
            const args = splitByCommasOutsideQuotes(match[1]);
            const parsedArgs = args.map(arg => parsePrintLine(arg));
            stdout += parsedArgs.join(' ') + '\n';
            found = true;
          }
          if (!found) {
            if (code.includes('System.out.println') || code.includes('System.out.print')) {
              stdout += `Hello, World!\n`;
            } else {
              stdout += `Class Main compiled and run successfully. (No System.out.println lines parsed)\n`;
            }
          }
        } else if (runLang === 'cpp') {
          const regex = /(?:std::)?cout\s*<<\s*([\s\S]*?);/g;
          let match;
          let found = false;
          while ((match = regex.exec(code)) !== null) {
            const parts = match[1].split('<<');
            let lineOut = '';
            for (let part of parts) {
              part = part.trim();
              if (part === 'endl' || part === 'std::endl') {
                lineOut += '\n';
              } else {
                lineOut += parsePrintLine(part);
              }
            }
            stdout += lineOut + '\n';
            found = true;
          }
          if (!found) {
            if (code.includes('cout')) {
              stdout += `Hello, World!\n`;
            } else {
              stdout += `C++ code compiled successfully. (No cout lines parsed)\n`;
            }
          }
        } else {
          stdout += `Simulated output successful.\n`;
        }
      } catch (err) {
        stderr = err.message;
      }

      const endTime = Date.now();
      resolve({
        stdout: stdout,
        stderr: stderr,
        compile_output: '',
        time: ((endTime - startTime) / 1000).toString(),
        memory: '3800',
        status: { id: 3, description: 'Accepted' }
      });
    }, 1500);
  });
}

/**
 * Executes source code via Judge0 API.
 * 
 * @param {string} code - Raw code string
 * @param {string} language - Target language ('javascript' | 'python' | 'java' | 'cpp')
 * @returns {Promise<object>} Run result metrics and outputs
 */
export async function executeCode(code, language) {
  const apiKey = import.meta.env.VITE_JUDGE0_API_KEY;
  const apiHost = import.meta.env.VITE_JUDGE0_API_HOST || 'judge0-ce.p.rapidapi.com';
  const apiEndpoint = import.meta.env.VITE_JUDGE0_API_URL || 'https://judge0-ce.p.rapidapi.com';

  const languageId = LANGUAGE_IDS[language] || 63;

  // Fallback to mock run if credentials are not specified
  if (!apiKey) {
    console.warn('[Judge0] No VITE_JUDGE0_API_KEY environment variable found. Falling back to local simulation.');
    return await runMockExecution(code, language);
  }

  const payload = {
    source_code: encodeBase64(code),
    language_id: languageId,
    stdin: encodeBase64('')
  };

  const headers = {
    'content-type': 'application/json',
    'X-RapidAPI-Key': apiKey,
    'X-RapidAPI-Host': apiHost
  };

  try {
    // 1. Submit Code Execution Order
    const submitResponse = await axios.post(
      `${apiEndpoint}/submissions?base64_encoded=true&wait=false`,
      payload,
      { headers }
    );

    const token = submitResponse.data.token;
    if (!token) {
      throw new Error('Failed to get submission token from Judge0');
    }

    // 2. Poll Status (max 15 attempts, 1s interval)
    let attempts = 0;
    const maxAttempts = 15;
    
    while (attempts < maxAttempts) {
      const pollResponse = await axios.get(
        `${apiEndpoint}/submissions/${token}?base64_encoded=true`,
        { headers }
      );

      const result = pollResponse.data;
      const statusId = result.status?.id;

      if (statusId === 1 || statusId === 2) {
        // Queueing or Processing
        attempts++;
        await new Promise((resolve) => setTimeout(resolve, 1000));
      } else {
        // Complete (success or fail)
        return {
          stdout: decodeBase64(result.stdout),
          stderr: decodeBase64(result.stderr),
          compile_output: decodeBase64(result.compile_output),
          time: result.time,
          memory: result.memory,
          status: result.status
        };
      }
    }

    throw new Error('Code execution timed out');
  } catch (err) {
    console.error('[Judge0] API error:', err);
    throw new Error(err.response?.data?.message || err.message || 'Error executing code');
  }
}
