import { spawn, execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { RawMT5Trade, MT5AccountInfo } from './types';

export interface MT5AuthResult {
  success: boolean;
  error?: string;
  errorCode?: number;
  message?: string;
  accountInfo?: MT5AccountInfo;
  trades?: RawMT5Trade[];
}

export class MT5Authenticator {
  /**
   * Discovers available Python binaries on the machine that have MetaTrader5 installed
   */
  static findPythonBinary(): string | null {
    // 1. Check PATH command names
    const pathCandidates = ['python', 'py', 'python3'];

    // 2. Check standard Windows user and program directories
    const specificCandidates: string[] = [];

    if (process.env.LOCALAPPDATA) {
      const localRoots = [
        path.join(process.env.LOCALAPPDATA, 'Programs', 'Python'),
        path.join(process.env.LOCALAPPDATA, 'Python')
      ];
      for (const localPrograms of localRoots) {
        if (fs.existsSync(localPrograms)) {
          try {
            const dirs = fs.readdirSync(localPrograms);
            for (const d of dirs) {
              const pyExe = path.join(localPrograms, d, 'python.exe');
              if (fs.existsSync(pyExe)) specificCandidates.push(pyExe);
            }
          } catch {}
        }
      }
    }

    const progFiles = [process.env['ProgramFiles'], process.env['ProgramFiles(x86)'], 'C:\\Program Files', 'C:\\Program Files (x86)'].filter(Boolean) as string[];
    for (const pf of progFiles) {
      if (fs.existsSync(pf)) {
        try {
          const dirs = fs.readdirSync(pf);
          for (const d of dirs) {
            if (d.toLowerCase().startsWith('python')) {
              const pyExe = path.join(pf, d, 'python.exe');
              if (fs.existsSync(pyExe)) specificCandidates.push(pyExe);
            }
          }
        } catch {}
      }
    }

    if (process.env.USERPROFILE) {
      const condaPaths = [
        path.join(process.env.USERPROFILE, 'miniconda3', 'python.exe'),
        path.join(process.env.USERPROFILE, 'anaconda3', 'python.exe'),
        path.join(process.env.USERPROFILE, '.conda', 'python.exe')
      ];
      for (const cp of condaPaths) {
        if (fs.existsSync(cp)) specificCandidates.push(cp);
      }
    }

    // Combine unique candidates (PATH commands first, then specific files)
    const allCandidates = Array.from(new Set([...pathCandidates, ...specificCandidates]));

    // Pass 1: Find a candidate that can successfully import MetaTrader5
    for (const candidate of allCandidates) {
      try {
        const checkCmd = candidate.includes(' ') ? `"${candidate}"` : candidate;
        const output = execSync(`${checkCmd} -c "import MetaTrader5; print('MT5_READY')"`, {
          timeout: 4000,
          windowsHide: true,
          stdio: ['ignore', 'pipe', 'ignore'],
          encoding: 'utf8'
        });
        if (output && output.includes('MT5_READY')) {
          console.log(`[MT5Authenticator] Found working Python with MetaTrader5: ${candidate}`);
          return candidate;
        }
      } catch {}
    }

    // Pass 2: Fallback to any working Python executable
    for (const candidate of allCandidates) {
      try {
        const checkCmd = candidate.includes(' ') ? `"${candidate}"` : candidate;
        execSync(`${checkCmd} --version`, {
          timeout: 3000,
          windowsHide: true,
          stdio: ['ignore', 'pipe', 'ignore']
        });
        console.log(`[MT5Authenticator] Found Python binary (without MetaTrader5 verified): ${candidate}`);
        return candidate;
      } catch {}
    }

    return 'python';
  }

  /**
   * Authenticate and verify MT5 Login ID, Server, and Password directly with MT5 terminal
   */
  static async verifyCredentials(login: string, password: string, server: string): Promise<MT5AuthResult> {
    const cleanLogin = (login || '').trim();
    const cleanPass = (password || '').trim();
    const cleanServer = (server || '').trim();

    if (!cleanLogin) {
      return { success: false, error: 'Login ID is required.' };
    }
    if (!cleanServer) {
      return { success: false, error: 'Server is mandatory. Please select or enter your MT5 broker server.' };
    }

    const pythonBin = this.findPythonBinary();
    if (!pythonBin) {
      return {
        success: false,
        error: 'PYTHON_NOT_FOUND',
        message: 'Python was not detected on your system. Please install Python 3 and run "python -m pip install MetaTrader5 requests" or run the MT5 Live Bridge script.'
      };
    }

    // Resolve path to mt5_authenticator.py
    const candidateScriptPaths = [
      path.join(__dirname, 'mt5_authenticator.py'),
      path.join(__dirname, '../../src/main/mt5/mt5_authenticator.py'),
      path.join(process.cwd(), 'src', 'main', 'mt5', 'mt5_authenticator.py')
    ];

    let scriptPath = candidateScriptPaths.find((p) => fs.existsSync(p));

    // Fallback: write to temp directory if not found in relative paths
    if (!scriptPath) {
      try {
        const tempPath = path.join(process.env.TEMP || process.env.TMP || os.tmpdir(), 'sids_mt5_auth.py');
        const fallbackScript = `import sys, os, json, datetime
try:
    import MetaTrader5 as mt5
except ImportError:
    print(json.dumps({"success": False, "error": "MODULE_NOT_FOUND", "message": "The 'MetaTrader5' Python package is not installed."}))
    sys.exit(0)

try:
    raw = sys.stdin.read().strip()
    creds = json.loads(raw) if raw else {}
    acc_login = int(creds.get("login", 0))
    acc_pass = str(creds.get("password", ""))
    acc_server = str(creds.get("server", "")).strip()

    init_ok = mt5.initialize(login=acc_login, password=acc_pass, server=acc_server, timeout=15000) or mt5.initialize(timeout=15000)
    if not init_ok:
        last_err = mt5.last_error()
        print(json.dumps({"success": False, "error": "TERMINAL_INIT_FAILED", "errorCode": last_err[0], "message": f"Could not connect to MT5 terminal: {last_err[1]} (Error {last_err[0]}). Please ensure MT5 is open."}))
        sys.exit(0)

    acc = mt5.account_info()
    if acc is None or str(acc.login) != str(acc_login):
        if not mt5.login(login=acc_login, password=acc_pass, server=acc_server, timeout=15000):
            last_err = mt5.last_error()
            print(json.dumps({"success": False, "error": "AUTH_FAILED", "errorCode": last_err[0], "message": f"MT5 Authentication Failed: Invalid Login ID #{acc_login}, Password, or Server."}))
            sys.exit(0)
        acc = mt5.account_info()

    broker = acc.company or acc.server or "MT5 Broker"
    print(json.dumps({
        "success": True,
        "account_info": {
            "account_number": str(acc.login), "broker": broker, "server": acc.server,
            "currency": acc.currency, "balance": float(acc.balance), "equity": float(acc.equity),
            "profit": float(acc.profit), "margin": float(acc.margin), "margin_free": float(acc.margin_free), "leverage": int(acc.leverage)
        },
        "trades": [],
        "message": f"Successfully authenticated MT5 Account #{acc.login} on {acc.server} ({broker})!"
    }))
except Exception as ex:
    print(json.dumps({"success": False, "error": "PYTHON_EXEC_ERROR", "message": str(ex)}))
`;
        fs.writeFileSync(tempPath, fallbackScript, 'utf8');
        scriptPath = tempPath;
      } catch (err: any) {
        return {
          success: false,
          error: 'SCRIPT_WRITE_ERROR',
          message: `Failed to prepare MT5 authenticator script: ${err.message}`
        };
      }
    }

    return new Promise((resolve) => {
      try {
        const proc = spawn(pythonBin, [scriptPath!], {
          windowsHide: true,
          timeout: 20000
        });

        let stdout = '';
        let stderr = '';

        proc.stdout.on('data', (data) => {
          stdout += data.toString();
        });

        proc.stderr.on('data', (data) => {
          stderr += data.toString();
        });

        proc.on('error', (err) => {
          resolve({
            success: false,
            error: 'PROCESS_SPAWN_ERROR',
            message: `Failed to spawn Python process: ${err.message}. Ensure Python is installed and accessible.`
          });
        });

        proc.on('close', (code) => {
          try {
            const cleanOutput = stdout.trim();
            if (!cleanOutput) {
              return resolve({
                success: false,
                error: 'EMPTY_OUTPUT',
                message: stderr.trim() || 'No output returned from MT5 authentication process.'
              });
            }

            const jsonStart = cleanOutput.indexOf('{');
            const jsonEnd = cleanOutput.lastIndexOf('}');
            if (jsonStart === -1 || jsonEnd === -1) {
              return resolve({
                success: false,
                error: 'INVALID_JSON',
                message: cleanOutput || stderr
              });
            }

            const parsed = JSON.parse(cleanOutput.substring(jsonStart, jsonEnd + 1));
            resolve(parsed);
          } catch (e: any) {
            resolve({
              success: false,
              error: 'PARSE_ERROR',
              message: `Failed to parse MT5 response: ${e.message}. Output: ${stdout}`
            });
          }
        });

        // Send credentials via stdin securely
        proc.stdin.write(
          JSON.stringify({
            login: cleanLogin,
            password: cleanPass,
            server: cleanServer
          })
        );
        proc.stdin.end();
      } catch (err: any) {
        resolve({
          success: false,
          error: 'UNEXPECTED_ERROR',
          message: err.message || 'Unexpected error validating MT5 credentials.'
        });
      }
    });
  }
}
