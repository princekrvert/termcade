export interface GoProjectFile {
  path: string;
  layer: 'Documentation' | 'Entry & CLI' | 'Core & Security' | 'Data & Services' | 'TUI & Games' | 'Build & Config';
  summary: string;
  language: 'go' | 'makefile' | 'gomod' | 'markdown';
  content: string;
}

export function generateBashBootstrapScript(files: GoProjectFile[]): string {
  const lines: string[] = [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    '',
    '# TermCade Bootstrap Script for Linux, macOS, and Termux',
    '# Generated for github.com/princekrvert/termcade',
    '# Smart directory guard: writes into current folder if already named "termcade",',
    '# preventing a nested termcade/termcade folder.',
    '',
    'if [ "$(basename "$PWD")" != "termcade" ] && [ ! -d ".git" ]; then',
    '  mkdir -p "termcade"',
    '  cd "termcade"',
    'fi',
    '',
  ];

  for (const file of files) {
    const dir = file.path.includes('/') ? file.path.slice(0, file.path.lastIndexOf('/')) : '';
    if (dir) {
      lines.push(`mkdir -p "${dir}"`);
    }
    lines.push(`cat << 'TERMCADE_EOF' > "${file.path}"`);
    lines.push(file.content);
    lines.push('TERMCADE_EOF');
    lines.push('');
  }

  lines.push('echo "Installing Go dependencies..."');
  lines.push('go mod tidy');
  lines.push('echo ""');
  lines.push('echo "TermCade is ready! Run:"');
  lines.push('echo "  go run ./cmd/termcade"');

  return lines.join('\n');
}

export function generatePowerShellBootstrapScript(files: GoProjectFile[]): string {
  const lines: string[] = [
    '# TermCade Bootstrap Script for Windows PowerShell',
    '# Generated for github.com/princekrvert/termcade',
    '$ErrorActionPreference = "Stop"',
    '',
    'if ((Split-Path -Leaf (Get-Location)) -ne "termcade" -and -not (Test-Path ".git")) {',
    '  New-Item -ItemType Directory -Force -Path "termcade" | Out-Null',
    '  Set-Location "termcade"',
    '}',
    '',
  ];

  for (const file of files) {
    const winPath = file.path.replace(/\//g, '\\');
    const dir = file.path.includes('/') ? file.path.slice(0, file.path.lastIndexOf('/')).replace(/\//g, '\\') : '';
    if (dir) {
      lines.push(`New-Item -ItemType Directory -Force -Path "${dir}" | Out-Null`);
    }
    lines.push(`@'`);
    lines.push(file.content);
    lines.push(`'@ | Set-Content -Encoding UTF8 -Path "${winPath}"`);
    lines.push('');
  }

  lines.push('Write-Host "Installing Go dependencies..."');
  lines.push('go mod tidy');
  lines.push('Write-Host "TermCade is ready! Run: go run ./cmd/termcade"');

  return lines.join('\n');
}
