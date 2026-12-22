const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function readDotEnv() {
  const envPath = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) {
    console.error('ERROR: No .env file found at', envPath);
    process.exit(1);
  }
  const content = fs.readFileSync(envPath, 'utf8');
  const vars = {};
  content.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) return;
    let key = trimmed.substring(0, eqIndex).trim();
    let value = trimmed.substring(eqIndex + 1).trim();
    if ((value.startsWith("'") && value.endsWith("'")) ||
        (value.startsWith('"') && value.endsWith('"'))) {
      value = value.slice(1, -1);
    }
    vars[key] = value;
  });
  return vars;
}

function generateEnvContent(vars, production, buildId) {
  return `export const environment = {
  production: ${production},
  version: ${JSON.stringify(appVersion)},
  buildId: ${JSON.stringify(buildId)},
  apiBaseUrl: ${JSON.stringify(vars.API_BASE_URL || '')},
  loginAction: ${JSON.stringify(vars.LOGIN_ACTION || '')},
  appName: ${JSON.stringify(vars.APP_NAME || '')},
  imagesBaseUrl: ${JSON.stringify(vars.IMAGES_BASE_URL || '')},
  nodeApiBaseUrl: ${JSON.stringify(vars.NODE_API_BASE_URL || '')},
  ssoBaseUrl: ${JSON.stringify(vars.SSO_BASE_URL || '')},
  ssoRedirect: ${JSON.stringify(vars.SSO_REDIRECT || '')},
  wsUrl: ${JSON.stringify(vars.WS_URL || '')}
};
`;
}

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('Usage: node scripts/ng.js <serve|build> [options...]');
  process.exit(1);
}

const command = args[0];
const envVars = readDotEnv();
const isProduction = command === 'build' && args.some(a => a.includes('production'));
const root = path.join(__dirname, '..');

// package.json manda: se versiona con git, mientras que el .env del servidor no se
// actualiza en el deploy y dejaría publicado un número de versión viejo.
const appVersion = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
if (envVars.APP_VERSION && envVars.APP_VERSION !== appVersion) {
  console.warn(`AVISO: APP_VERSION=${envVars.APP_VERSION} en .env difiere de package.json (${appVersion}); se usa package.json`);
}

// Generate environment files. buildId identifica este build: se embebe en el bundle
// y se publica en version.json para que el cliente detecte si quedó una versión vieja.
const buildId = String(Date.now());
const devContent = generateEnvContent(envVars, false, buildId);
const prodContent = generateEnvContent(envVars, true, buildId);
fs.writeFileSync(path.join(root, 'src', 'environments', 'environment.ts'), devContent);
fs.writeFileSync(path.join(root, 'src', 'environments', 'environment.prod.ts'), prodContent);

const versionInfo = {
  version: appVersion,
  buildId
};
fs.writeFileSync(path.join(root, 'src', 'version.json'), JSON.stringify(versionInfo, null, 2) + '\n');

console.log(`📝 environment files generated from .env (production: ${isProduction})`);

const ngBin = path.join(root, 'node_modules', '.bin', 'ng');
const ngArgs = args.slice(1);
const allArgs = [command, ...ngArgs];

console.log(`🚀 ng ${command} ${ngArgs.join(' ')}`);
const result = spawnSync(ngBin, allArgs, {
  stdio: 'inherit',
  cwd: root
});

process.exit(result.status ?? 1);
