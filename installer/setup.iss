; Sensör Verilerinde Anomali Tespiti — Grup 9
; Kurulum sihirbazı: dist_app/ altındaki iki exe'yi paketler.

#define MyAppName "Sensor Verilerinde Anomali Tespiti - Grup 9"
#define MyAppVersion "1.0"
#define MyAppPublisher "Grup 9"
#define MyAppExeName "SensorAnomaliTespiti_Grup9.exe"

[Setup]
AppId={{B7E3D9F0-4C2A-4E8B-9A1D-2F6C8E0A5B3D}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={autopf}\{#MyAppName}
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes
OutputDir=..\dist_setup
OutputBaseFilename=SensorAnomaliTespiti_Grup9_Setup
SetupIconFile=..\grup9.ico
Compression=lzma
SolidCompression=yes
WizardStyle=modern
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=lowest

[Languages]
Name: "turkish"; MessagesFile: "compiler:Languages\Turkish.isl"

[Tasks]
Name: "desktopicon"; Description: "Masaüstü simgesi oluştur"; GroupDescription: "Ek simgeler:"

[Files]
Source: "..\dist_app\{#MyAppExeName}"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\dist_app\backend.exe"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"
Name: "{group}\{cm:UninstallProgram,{#MyAppName}}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#StringChange(MyAppName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent
