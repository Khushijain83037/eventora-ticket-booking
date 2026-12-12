# Local setup in one step (Windows):
#   1. Creates .env and .env.test with random secrets, if they don't exist yet.
#   2. Creates the ticketing_app role and both databases (psql asks for YOUR postgres password).
#   3. Applies the migrations to both databases and loads the sample data.
# Secrets stay in the two .env files, which git ignores. Nothing is printed.
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

function New-Secret([int]$bytes) {
  $buffer = New-Object byte[] $bytes
  [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($buffer)
  -join ($buffer | ForEach-Object { $_.ToString('x2') })
}

function Write-EnvFile([string]$file, [string]$text) {
  # UTF-8 without a BOM: a BOM would hide the first setting from dotenv.
  [System.IO.File]::WriteAllText((Join-Path (Get-Location) $file), $text, (New-Object System.Text.UTF8Encoding $false))
}

function Read-EnvValue([string]$file, [string]$name) {
  $line = Get-Content $file | Where-Object { $_ -match "^$name=" } | Select-Object -First 1
  if ($line) { $line.Substring($name.Length + 1) } else { $null }
}

if (-not (Test-Path .env)) {
  $appPassword = New-Secret 24
  $content = @"
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://ticketing_app:$appPassword@localhost:5432/ticketing?schema=public
JWT_SECRET=$(New-Secret 48)
JWT_EXPIRES_IN=1h
BCRYPT_COST=12
FRONTEND_ORIGIN=http://localhost:5173

# Admin account created by npm run db:seed. Change the password if you like, then seed again.
ADMIN_NAME=Eventora Admin
ADMIN_EMAIL=admin@eventora.test
ADMIN_PASSWORD=$(New-Secret 12)
"@
  Write-EnvFile .env $content
  Write-Host 'Created .env'
}

$databaseUrl = Read-EnvValue .env 'DATABASE_URL'
if ($databaseUrl -notmatch '^postgresql://ticketing_app:([^@]+)@') { throw 'DATABASE_URL in .env must use the ticketing_app role' }
$appPassword = $Matches[1]

if (-not (Test-Path .env.test)) {
  $content = @"
NODE_ENV=test
DATABASE_URL=postgresql://ticketing_app:$appPassword@localhost:5432/ticketing_test?schema=public
JWT_SECRET=$(New-Secret 48)
JWT_EXPIRES_IN=1h
BCRYPT_COST=4
FRONTEND_ORIGIN=http://localhost:5173
"@
  Write-EnvFile .env.test $content
  Write-Host 'Created .env.test'
}

$psql = (Get-Command psql -ErrorAction SilentlyContinue).Source
if (-not $psql) {
  $psql = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\psql.exe' -ErrorAction SilentlyContinue |
    Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName
}
if (-not $psql) { throw 'psql was not found. Install PostgreSQL or add its bin folder to PATH.' }

Write-Host 'psql will now ask for the password of the postgres superuser.'
$env:TICKETING_APP_PASSWORD = $appPassword
try {
  & $psql -U postgres -h localhost -d postgres -f scripts/setup-db.sql
  if ($LASTEXITCODE -ne 0) { throw 'Database setup failed.' }
} finally {
  Remove-Item Env:TICKETING_APP_PASSWORD
}

npx prisma migrate deploy
if ($LASTEXITCODE -ne 0) { throw 'Migrating ticketing failed.' }

$env:DATABASE_URL = Read-EnvValue .env.test 'DATABASE_URL'
try {
  npx prisma migrate deploy
  if ($LASTEXITCODE -ne 0) { throw 'Migrating ticketing_test failed.' }
} finally {
  Remove-Item Env:DATABASE_URL
}

npm run db:seed
Write-Host 'Done. Start the API with: npm run dev'
