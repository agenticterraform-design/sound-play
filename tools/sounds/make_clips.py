"""Make every missing sound clip so the app never falls back to the phone's own voice.

    python tools/sounds/make_clips.py            # make missing clips with the free Windows voice (placeholders)
    python tools/sounds/make_clips.py --list     # just list what is missing

It asks tools/check_content.mjs (needs Node) which keys are missing, speaks each one with Windows' built-in
voice (Microsoft Zira, through System.Speech; sounds use IPA so "sh" is said as a sound, not as letters),
then trims the silence, evens out the loudness and saves sounds/<key>.mp3 (needs ffmpeg).
Existing clips are never touched. Keys made here are listed in tools/sounds/placeholders.json,
so they can be replaced later by a better voice (ElevenLabs, or a parent's recording in My voice).
"""
import json, pathlib, subprocess, sys, tempfile

root = pathlib.Path(__file__).resolve().parents[2]
sounds = root / 'sounds'
ph_file = root / 'tools' / 'sounds' / 'placeholders.json'
# sounds that can be held get a long mark so they are easier to hear
HOLD = {'v', 'z', 'sh', 'th', 'ng', 'f', 's', 'm', 'n', 'l', 'r'}

def missing():
    out = subprocess.run(['node', str(root / 'tools' / 'check_content.mjs'), '--json'], capture_output=True, text=True, encoding='utf-8', check=True)
    return json.loads(out.stdout)

def ps_quote(s):
    return "'" + s.replace("'", "''") + "'"

def main():
    need = missing()
    if '--list' in sys.argv or not need:
        print(f'{len(need)} clips missing'); [print(' ', k, '=', v['text']) for k, v in need.items()]; return
    tmp = pathlib.Path(tempfile.mkdtemp(prefix='clips_'))
    lines = ['Add-Type -AssemblyName System.Speech', '$s = New-Object System.Speech.Synthesis.SpeechSynthesizer',
             "$s.SelectVoice('Microsoft Zira Desktop')", '$s.Rate = -2']
    items = []
    for i, (key, v) in enumerate(need.items()):
        wav = tmp / f'{i}.wav'; items.append((key, wav))
        lines.append('$p = New-Object System.Speech.Synthesis.PromptBuilder')
        if key.startswith('S:') and v.get('ipa'):
            ipa = v['ipa'] + ('ː' if key[2:] in HOLD and 'ː' not in v['ipa'] else '')
            lines.append(f"$p.AppendTextWithPronunciation({ps_quote(v['text'])}, {ps_quote(ipa)})")
        else:
            lines.append(f"$p.AppendText({ps_quote(v['text'])})")
        lines.append(f"$s.SetOutputToWaveFile({ps_quote(str(wav))}); $s.Speak($p)")
    lines.append('$s.SetOutputToNull()')
    script = tmp / 'speak.ps1'; script.write_text('\n'.join(lines), encoding='utf-8-sig')
    print(f'speaking {len(items)} clips ...')
    subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', str(script)], check=True)
    trim = 'silenceremove=start_periods=1:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse'
    made = []
    for key, wav in items:
        out = sounds / (key.replace(':', '_') + '.mp3')
        r = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(wav), '-af',
                            f'{trim},loudnorm=I=-17:TP=-1.5:LRA=11,adelay=40,apad=pad_dur=0.06',
                            '-ac', '1', '-ar', '24000', '-b:a', '48k', str(out)])
        if r.returncode == 0 and out.exists() and out.stat().st_size > 1200: made.append(key)
        else: print('  FAILED', key); out.unlink(missing_ok=True)
    old = json.loads(ph_file.read_text(encoding='utf-8')) if ph_file.exists() else []
    ph_file.write_text(json.dumps(sorted(set(old) | set(made)), indent=0), encoding='utf-8')
    print(f'made {len(made)} clips; {len(items) - len(made)} failed')

if __name__ == '__main__':
    main()
