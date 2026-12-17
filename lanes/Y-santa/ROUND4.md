# Round 4, lane Y: a sleigh ride for two
After meeting Santa (Y3), he offers "Ngồi xe tuần lộc nhé?". Both characters sit in the sleigh (seat sockets, sit
clip), the reindeer team lifts off and flies a 60-80 s spline over the village: around the tree top, past the church
tower, over the frozen pond with skaters waving (lane M villagers), above the aurora, a loop around the moon, and lands
back at the market street. Camera: smooth follow with 2-3 cinematic cuts, phone-safe (no roll > 10°), a "Xuống xe"
button any time. Online: both players ride together (send 'sleigh' events via the existing net bus; lane O owns the
protocol: write the message shape in lanes/Y-santa/O-request.md and implement locally with graceful solo fallback).
Budget ≤ +4 draw calls, no new downloads. Proof: 667x375 frame strip + video-like sequence, node --test green.
