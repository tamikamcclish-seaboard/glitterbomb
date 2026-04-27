import { spawn, SpawnOptionsWithoutStdio } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export interface PythonCliResult {
  success: boolean;
  outputPath?: string;
  stdout: string;
  stderr: string;
  error?: string;
}

interface PythonCliOptions {
  inputType: 'upload' | 'paste' | 'chat';
  inputPath?: string;
  inputText?: string;
  outputPath: string;
  provider?: string;
}

export async function callPythonCli(options: PythonCliOptions): Promise<PythonCliResult> {
  return new Promise((resolve) => {
    const {
      inputType,
      inputPath,
      inputText,
      outputPath,
      provider = 'none',
    } = options;

    const pythonExe = process.env.PYTHON_EXE || 'python';
    const pythonCliPath = process.env.PYTHON_CLI_PATH || './src';

    // Build command arguments
    const args: string[] = [
      '-m',
      'src.cli',
      '--provider',
      provider,
      '--output',
      outputPath,
    ];

    if (inputType === 'upload' && inputPath) {
      args.push('--upload', inputPath);
    } else if (inputType === 'paste' && inputText) {
      args.push('--paste', inputText);
    } else if (inputType === 'chat' && inputText) {
      args.push('--chat', inputText);
    }

    console.log(`🐍 Spawning Python CLI: ${pythonExe} ${args.join(' ')}`);

    const spawnOptions: SpawnOptionsWithoutStdio = {
      cwd: path.resolve(__dirname, '../../../'),
      shell: process.platform === 'win32',
    };

    const process_ = spawn(pythonExe, args, spawnOptions);
    let stdout = '';
    let stderr = '';

    process_.stdout?.on('data', (data) => {
      stdout += data.toString();
      console.log(`[Python STDOUT] ${data}`);
    });

    process_.stderr?.on('data', (data) => {
      stderr += data.toString();
      console.log(`[Python STDERR] ${data}`);
    });

    process_.on('close', (code) => {
      if (code === 0) {
        // Check if output file exists
        if (fs.existsSync(outputPath)) {
          console.log(`✓ Python CLI succeeded. Output: ${outputPath}`);
          resolve({
            success: true,
            outputPath,
            stdout,
            stderr,
          });
        } else {
          console.error(`❌ Python CLI completed but output file not found: ${outputPath}`);
          resolve({
            success: false,
            stdout,
            stderr,
            error: 'Output file not generated. Check Python CLI logs.',
          });
        }
      } else {
        console.error(`❌ Python CLI failed with code ${code}`);
        resolve({
          success: false,
          stdout,
          stderr,
          error: `Python CLI exited with code ${code}. ${stderr}`,
        });
      }
    });

    process_.on('error', (err) => {
      console.error('❌ Failed to spawn Python CLI:', err);
      resolve({
        success: false,
        stdout,
        stderr,
        error: `Failed to spawn Python process: ${err.message}`,
      });
    });
  });
}

export async function generateMockDiagram(text: string): Promise<string> {
  // Mock SVG diagram for MVP (when Python CLI not available)
  const lines = text.split('\n').filter((l) => l.trim());
  const boxes = Math.min(lines.length, 5);

  const svgBoxes = Array.from({ length: boxes }, (_, i) => {
    const y = 50 + i * 80;
    return `
      <rect x="100" y="${y}" width="200" height="60" fill="#e3f2fd" stroke="#0066cc" stroke-width="2" rx="4"/>
      <text x="200" y="${y + 35}" font-size="12" text-anchor="middle" fill="#0066cc" font-weight="bold">
        ${text.split('\n')[i]?.substring(0, 20) || `Step ${i + 1}`}
      </text>
    `;
  });

  const arrows = Array.from({ length: boxes - 1 }, (_, i) => {
    const y1 = 110 + i * 80;
    const y2 = 50 + (i + 1) * 80;
    return `
      <line x1="200" y1="${y1}" x2="200" y2="${y2}" stroke="#0066cc" stroke-width="2" marker-end="url(#arrowhead)"/>
    `;
  });

  return `
    <svg width="400" height="${50 + boxes * 80}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <marker id="arrowhead" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto">
          <polygon points="0,0 10,5 0,10" fill="#0066cc"/>
        </marker>
      </defs>
      <text x="200" y="30" font-size="16" font-weight="bold" text-anchor="middle" fill="#333">Process Flow</text>
      ${svgBoxes.join('\n')}
      ${arrows.join('\n')}
    </svg>
  `;
}
