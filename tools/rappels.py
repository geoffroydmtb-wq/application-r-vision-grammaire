#!/usr/bin/env python3
"""Crée les fichiers de rappel quotidien (rappels/rappel-HHMM.ics), de 6 h à 23 h 30."""
import pathlib
root = pathlib.Path(__file__).resolve().parent.parent
url = "https://geoffroydmtb-wq.github.io/application-r-vision-grammaire/"
out = root / "rappels"; out.mkdir(exist_ok=True)
for h in range(6, 24):
    for m in (0, 30):
        hm = f"{h:02d}{m:02d}"
        lines = [
            "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//GMZ Group//Grammaire anglaise//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
            "BEGIN:VEVENT",
            f"UID:rappel-grammaire-{hm}@gmz-group",
            "DTSTAMP:20261213T000000Z",
            f"DTSTART:20261214T{hm}00",
            "DURATION:PT15M",
            "RRULE:FREQ=DAILY",
            "SUMMARY:Grammaire anglaise : séance du jour",
            f"DESCRIPTION:Tes cartes et ton mini-QCM t'attendent.\\n{url}",
            f"URL:{url}",
            "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Grammaire anglaise : séance du jour", "TRIGGER:PT0M", "END:VALARM",
            "END:VEVENT", "END:VCALENDAR",
        ]
        def fold(l):
            b = l.encode("utf-8"); parts = []
            while len(b) > 74:
                cut = 74
                while (b[cut] & 0xC0) == 0x80: cut -= 1
                parts.append(b[:cut]); b = b[cut:]
            parts.append(b)
            return b"\r\n ".join(parts)
        (out / f"rappel-{hm}.ics").write_bytes(b"\r\n".join(fold(l) for l in lines) + b"\r\n")
print(len(list(out.glob("*.ics"))), "fichiers")
