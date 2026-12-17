# Round 8, lane G: release blockers from lane V round 5
V13 (the welcome-back greeting loses the handwritten font: font not preloaded / not in the SW cache / wrong family
fallback when offline) and V14 (the "Anh" nameplate shows through walls/inside rooms when the person is not visible:
occlusion test against the scene + hide when the partner is in another room/interior). Read lanes/V-qa/ISSUES.md
"Vòng 5" for repro and shots. Root cause and same-pattern sweep; prove online and offline at 667x375, 844x390.
