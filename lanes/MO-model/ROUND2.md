# Round 2, lane MO: rebase on main and regenerate the fits
Your test fails on main: "Stale model fitting: lantern" (lane S round 11 re-cut his Tuyết Tinh, Đèn Lồng, Đêm Sao
as menswear after your base). Merge main, re-run tools/blender/audit.py and your pack/distance steps on the current
GLBs, regenerate every fit, keep the fingerprint check, and re-run the pose/contact table. Proof: audit before/after
on the new GLBs, node --test green on main.
