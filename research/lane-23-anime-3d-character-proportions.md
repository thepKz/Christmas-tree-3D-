# Lane 23: Anime 3D character proportions in top games

> model gpt-6.3-astra xhigh · 156 web searches · 1805s · attempt 1

# Giáng sinh của hai ta — Adult anime character proportions and facial construction

**Research date:** December 18, 2026  
**Target:** Blender 5.1 scripted generation → meshopt-compressed GLB → Three.js r187, WebGL2, TypeScript, Vite  
**Art direction:** Original adult couple, 1.80 m and 1.70 m, black hair, contemporary high-end anime RPG aesthetic, optimized for landscape phones.

## Executive recommendation

For this project, I would use the more mature facial construction associated with *Honkai: Star Rail* and *Wuthering Waves*, the clean graphic shading of *Genshin Impact*, the expressive silhouettes of *Zenless Zone Zero*, and the attention to face-framing hair demonstrated by *Infinity Nikki*.

**Do not make the female character a uniformly scaled-down version of the male.** Give them almost equally sized heads, but different facial landmarks, eye shapes, necks, shoulder widths, jawlines and silhouettes.

| Recommended starting specification | Him | Her |
|---|---:|---:|
| Barefoot height | 1.800 m | 1.700 m |
| Anatomical heads tall | **7.50** | **7.23** |
| Head height, excluding hair | 240 mm | 235 mm |
| Head width, excluding hair | 180 mm | 174 mm |
| Shoulder width | 450 mm | 382 mm |
| Leg length, floor to crotch | 50% | 51% |
| Eye line, measured down from skull crown | 59.2% | 61.3% |
| Single eye opening | 42 × 15 mm | 44 × 19 mm |
| Iris diameter, horizontal | 22 mm | 25 mm |
| Mouth width | 38 mm | 34 mm |
| Hair geometry, initial LOD0 budget | 8–12k triangles | 12–18k triangles |

These are **proposed production specifications**, not purported confidential measurements from the reference games. The research and derivation follow.

The most consequential improvement to the current faces is likely to come from rebuilding the **eye–cheek–nose–jaw relationship**, rather than adding polygons or another shader effect. A convincing anime face is a carefully controlled three-dimensional object that produces a deliberately simplified two-dimensional image.

---

# 1. What the reference games actually do

## 1.1 Evidence quality and measurement conventions

There are three distinct kinds of evidence in this report:

- **Developer evidence:** production talks, technical presentations and direct interviews.
- **Measured evidence:** publicly documented measurements of models or screenshots, including my approximate pixel readings from the cited reference images.
- **Production targets:** my recommendations for this specific original couple.

The studios do not publish a standardized anthropometric specification covering every requested landmark. Ratios derived from images are affected by hair, footwear, perspective, posture and clothing. Community measurements of distributed MMD models are useful, but those models need not have exactly the same scale as their runtime equivalents.

For example, a February 2024 *Star Rail* investigation imported distributed models into Blender and found significant differences between their file scales and in-game presentation. A June 2025 *Genshin* comparison instead used chin height to avoid uncertainty from hairstyles. ([reddit.com](https://www.reddit.com/r/HonkaiStarRail/comments/1ati1s7/i_measured_the_heights_of_all_the_playable/))

For a reproducible Blender pipeline, use these definitions:

- `H`: floor to anatomical crown, excluding shoes and hair.
- `h`: anatomical crown to lowest chin point.
- `W`: maximum skull width, excluding ears and hair.
- `F`: maximum facial width across the cheeks, excluding ears.
- `S`: outer deltoid-to-deltoid width, excluding clothing.
- `L`: floor-to-crotch height, not floor-to-hip-joint height.
- `T`: shoulder-line-to-crotch vertical distance.

All facial percentages below are measured **downward from the crown**, unless explicitly stated otherwise.

## 1.2 Head-to-body ratios and overall design

| Game | Numerical evidence | Interpretation for this project |
|---|---|---|
| **Genshin Impact** | A February 3, 2023 HoYoLAB investigation reported Zhongli at **7.6 heads**, Raiden Shogun at **6.4**, with the author explicitly questioning the latter result. A separate August 14, 2023 Bilibili comparison found promotional art and in-game models differed by approximately **0.2 head for tall men** and **0.6 head for tall women**. | Strong facial readability, but older proportions can feel somewhat youthful. Do not directly model from promotional illustrations. ([hoyolab.com](https://www.hoyolab.com/article/16091119)) |
| **Honkai: Star Rail** | Community Blender measurements: Kafka **170 cm / 165 cm without shoes**, Acheron **173 / 166.5 cm**, Argenti **180.5 / 178.5 cm**, Gallagher **182.5 / 180 cm**, Welt **186 / 183 cm**. | Particularly useful adult design references. More differentiation between mature male and female facial construction. ([reddit.com](https://www.reddit.com/r/HonkaiStarRail/comments/1ati1s7/i_measured_the_heights_of_all_the_playable/)) |
| **Wuthering Waves** | A July 16, 2024 Japanese screenshot comparison reported Baizhi **7.9 heads**, Rover and Yinlin **7.8**, Danjin **7.6**, Jinhsi **7.3**. A separate Taiwanese model-screen comparison implies approximately **7.5–8.0 heads** for several adult men, based on its assumed 23 cm heads. | Long limbs, relatively small heads, elegant adult silhouettes. The reported numbers are community estimates, not rig specifications. ([op.gamers-labo.com](https://op.gamers-labo.com/2024/07/15/%E3%80%90%E9%B3%B4%E6%BD%AE%E3%80%91%E3%82%AD%E3%83%A3%E3%83%A9%E3%81%AE%E9%A0%AD%E8%BA%AB%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6%E3%81%A9%E3%81%86%E6%80%9D%E3%81%86%EF%BC%9F/)) |
| **Zenless Zone Zero** | HoYoWiki lists Grace at **170 cm**, Seth at **174 cm**, Lighter at **185 cm**. The 1.4 release introduced higher-precision character presentation on selected platforms and contexts. | Strong differentiation through shape, clothing, gesture and facial expression. Profile heights alone are not mesh measurements. ([wiki.hoyolab.com](https://wiki.hoyolab.com/pc/zzz/entry/27?lang=tr-tr)) |
| **Blue Protocol** | CEDEC 2021 documented **three body categories**, linked adjustment of head size and shoulders with height, shared skeletons, and separate geometry for certain large body types. | Excellent precedent for a parameterized generator rather than independent, unrestricted body sliders. ([cedil.cesa.or.jp](https://cedil.cesa.or.jp/cedil_sessions/view/2392)) |
| **Tower of Fantasy** | The official character-creation description includes height and neck-height adjustment. An October 2025 community estimate places the largest female and male player presets around **175 and 185 cm**, respectively. | Useful for understanding adjustable anime bodies; insufficient evidence for a single canonical face or head ratio. ([ht.wanmei.com](https://ht.wanmei.com/news/20200805/225938.html)) |
| **Infinity Nikki** | At GDC 2026, the version 2.X lead described an early gameplay design using a normal Nikki height of **1.6 m**. Infold's April and September 2025 production articles document repeated turnaround refinement and deliberate face-framing hair design. | Use the facial softness, hair composition and clothing silhouette principles, not Nikki's height as a direct template. ([automaton-media.com](https://automaton-media.com/articles/special-column/infinity-nikki-20260422-438998/)) |
| **Arknights: Endfield** | A March 4, 2026 community model comparison estimated male operators at about **7.3 heads**, including Wulfgard at approximately **182 cm** and Alesh at **185 cm**. The author could not establish an equally consistent female ratio. | Good reference for a less exaggerated, mature anime aesthetic. Treat the height estimates as provisional. ([reddit.com](https://www.reddit.com/r/EndfieldHusbandos/comments/1rkgh45/male_operator_height_theorycrafting/)) |

The broader conventional anime illustration guidance places grown adults around **7–8 heads**, which is consistent with the usable portions of these measurements. ([animeartmagazine.com](https://animeartmagazine.com/head-to-body-ratio-this-simple-anime-illustration-technique-will-give-you-perfect-proportions-every-time/))

### What this means for the couple

I recommend a middle ground rather than copying either extreme:

- **Male:** 7.4–7.7 anatomical heads; target 7.50.
- **Female:** 7.1–7.5 anatomical heads; target 7.23.
- Avoid going below approximately 6.8 anatomical heads unless intentionally pursuing a younger, cuter appearance.
- Avoid pushing both characters to 8.0–8.5 heads. At third-person phone distance, their faces would become unnecessarily small.

Hair changes the apparent result significantly. With 22 mm of male crown volume and 20 mm of female crown volume, the proposed characters appear approximately **6.95 and 6.75 visible hair-to-chin heads tall**, despite their larger anatomical ratios.

That distinction matters. A script that first constructs a seven-head body and then adds a large shell of hair can unexpectedly produce a bobblehead.

---

# 2. Direct measurements from public reference images

## 2.1 Independent screenshot readings

I inspected the linked reference images and estimated landmark distances in the displayed raster images. These are approximate manual readings, not measurements of proprietary mesh vertices. Allow roughly 3–8% uncertainty, and more where the silhouette is obscured.

| Reference | Approximate visible measurement | Derived ratio |
|---|---|---:|
| Zhongli, frontal model | Hair crown to chin ≈125 px; crown to lowest shoe edge ≈965 px | **7.7 visible heads** |
| Zhongli, same image | Eye centre

 ≈76 px below crown; chin ≈125 px below crown | **60.8%** down the visible head |
| Zhongli, same image | Mouth ≈107 px below crown | **85.6%** down the visible head |
| Zhongli, same image | Shoulder silhouette ≈218 px; main hair mass ≈108 px wide | **2.02×** visible head width |
| Zhongli, same image | Crotch to shoe bottom ≈518 px | **53.7%** of visible height |
| Zhongli, same image | Wrist/cuff to fingertips ≈85–93 px | **8.8–9.6%** of visible height |
| Raiden Shogun, frontal model | Hair crown to chin ≈141 px; crown to shoe bottom ≈943 px | **6.69 visible heads** |
| Raiden Shogun, same image | Eye centre ≈90 px below crown | **63.8%** down the visible head |
| Raiden Shogun, same image | Mouth ≈121 px below crown | **85.8%** down the visible head |
| Raiden Shogun, same image | Shoulder silhouette ≈178 px; cranial hair mass ≈115 px wide | **1.55×** visible head width |
| Raiden Shogun, same image | Wrist to fingertips ≈85–90 px | **9.0–9.5%** of visible height |

**Source images:** HoYoLAB, February 3, 2023, frontal character measurement study. The author reports 7.6 and 6.4 heads respectively using a slightly different footwear endpoint and acknowledges uncertainty. My readings above use the bottom visible shoe edge, excluding isolated hair tufts and ornaments from the crown. ([upload-os-bbs.hoyolab.com](https://upload-os-bbs.hoyolab.com/upload/2023/02/02/199325476/526739017ac7aec551c7f0197bc1765b_2267780346314723752.png?x-oss-process=image/resize,s_1000/auto-orient,0/interlace,1/format,webp/quality,q_70))

The difference between these two measurements is instructive. Even when looking at the same image, selecting the heel, toe, hair silhouette or scalp produces different answers.

### Facial measurements from the same references

| Measurement | Zhongli | Raiden Shogun |
|---|---:|---:|
| Estimated visible skin width around eyes | 66–72 px | 76–84 px |
| One eye, including major lash line | 19–21 px | 21–24 px |
| Eye width / visible face width | 26–32% | 25–32% |
| Inner-eye gap | 21–24 px | 22–26 px |
| Gap / one eye width | 1.0–1.25 | 0.9–1.24 |
| Estimated iris width | 9–11 px | 12–15 px |
| Iris width / eye width | 43–58% | 50–71% |
| Mouth width | 16–19 px | 13–17 px |
| Mouth width / visible face width | 22–29% | 15–22% |

These facial numbers have **lower confidence** than the body measurements because only approximately 70–80 pixels span the visible face. Hair also hides the outer cheeks. Do not interpret these as exact skin-mesh dimensions. ([upload-os-bbs.hoyolab.com](https://upload-os-bbs.hoyolab.com/upload/2023/02/02/199325476/526739017ac7aec551c7f0197bc1765b_2267780346314723752.png?x-oss-process=image/resize,s_1000/auto-orient,0/interlace,1/format,webp/quality,q_70))

A useful additional reference is the December 21, 2024 HoYoLAB comparison of tall male models by `t_uo`, updated in May 2025. Its larger frontal images make it easier to see the unusually wide, shallow eye openings, very restrained nose shading, narrow mouth strokes and differences in shoulder construction between characters. ([upload-os-bbs.hoyolab.com](https://upload-os-bbs.hoyolab.com/upload/2024/12/21/151231570/1d97a1f5b3718c16cf3cacdcb2b077d6_2087158510216511683.png?x-oss-process=image/resize,s_1000/auto-orient,0/interlace,1/format,webp/quality,q_70))

**The takeaway for this project:** the important difference between the male and female eye designs is not simply how wide they are. It is how tall they are, how much iris is exposed, and how the upper lash cuts across the iris.

---

## 2.2 Other published measurements, including 2025–2026 research

The following are independent community measurements, not publisher specifications. They are useful because they establish the range of stylization possible in commercial anime games.

| Game | Character / model | Reported measurement | Evidence quality |
|---|---|---|---|
| Genshin Impact | Tall male, Zhongli | 7.6 heads | Frontal image with measurement grid, February 2023. ([hoyolab.com](https://www.hoyolab.com/article/16091119)) |
| Genshin Impact | Tall female, Raiden | 6.4 heads by the original author; approximately 6.7 using the shoe endpoint | Frontal image with measurement grid. ([upload-os-bbs.hoyolab.com](https://upload-os-bbs.hoyolab.com/upload/2023/02/02/199325476/e0ca65992205cce2c3a3cb4bec04b4ee_8542180428674011513.png?x-oss-process=image/resize,s_1000/auto-orient,0/interlace,1/format,webp/quality,q_70)) |
| Wuthering Waves | Baizhi | 7.9 heads | Japanese player measurement, July 16, 2024; method insufficiently documented. ([op.gamers-labo.com](https://op.gamers-labo.com/2024/07/15/%E3%80%90%E9%B3%B4%E6%BD%AE%E3%80%91%E3%82%AD%E3%83%A3%E3%83%A9%E3%81%AE%E9%A0%AD%E8%BA%AB%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6%E3%81%A9%E3%81%86%E6%80%9D%E3%81%86%EF%BC%9F/)) |
| Wuthering Waves | Rover and Yinlin | 7.8 heads | Same source. ([op.gamers-labo.com](https://op.gamers-labo.com/2024/07/15/%E3%80%90%E9%B3%B4%E6%BD%AE%E3%80%91%E3%82%AD%E3%83%A3%E3%83%A9%E3%81%AE%E9%A0%AD%E8%BA%AB%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6%E3%81%A9%E3%81%86%E6%80%9D%E3%81%86%EF%BC%9F/)) |
| Wuthering Waves | Jinhsi | 7.3 heads | Same source. ([op.gamers-labo.com](https://op.gamers-labo.com/2024/07/15/%E3%80%90%E9%B3%B4%E6%BD%AE%E3%80%91%E3%82%AD%E3%83%A3%E3%83%A9%E3%81%AE%E9%A0%AD%E8%BA%AB%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6%E3%81%A9%E3%81%86%E6%80%9D%E3%81%86%EF%BC%9F/)) |
| Wuthering Waves | Xiangli Yao | Approximately 7.5 heads | Derived from author's assumed 23 cm head and 173 cm height; screenshot-based, not canonical. ([forum.gamer.com.tw](https://forum.gamer.com.tw/G2.php?bsn=74934&sn=746&utm_source=openai)) |
| Wuthering Waves | Aalto | Approximately 8 heads | Derived from author's 23 cm scale and adjusted 185 cm estimate. ([forum.gamer.com.tw](https://forum.gamer.com.tw/G2.php?bsn=74934&sn=746&utm_source=openai)) |
| Zenless Zone Zero | Yixuan | 172 cm; estimated 21 cm head, approximately 8.2 heads | July 31, 2025 report of community calculations; low confidence in the head measurement. ([s.inside-games.jp](https://s.inside-games.jp/article/2025/07/31/170054.html)) |
| Zenless Zone Zero | Grace Howard | 170 cm | Official HoYoWiki profile. ([wiki.hoyolab.com](https://wiki.hoyolab.com/pc/zzz/entry/27?lang=tr-tr&utm_source=openai)) |
| Zenless Zone Zero | Lighter | 185 cm | Official HoYoWiki profile. ([wiki.hoyolab.com](https://wiki.hoyolab.com/pc/zzz/entry/530?lang=zh-cn&utm_source=openai)) |
| Arknights: Endfield | Male operators | Approximately 7.3 heads; Wulfgard 182 cm, Alesh 185 cm, Pogranichnik 190 cm | Independent 3D-model comparison, March 4, 2026. ([reddit.com](https://www.reddit.com/r/EndfieldHusbandos/comments/1rkgh45/male_operator_height_theorycrafting/?utm_source=openai)) |
| Infinity Nikki | Nikki | Approximately 160 cm without elevated footwear | Independent model comparison and in-game scale measurements, 2025–2026. ([reddit.com](https://www.reddit.com/r/InfinityNikki/comments/1l4c97f/a_quick_height_comparison_while_i_try_to_come_up/?utm_source=openai)) |

### Why concept art is a dangerous measurement source

On August 14, 2023, a Bilibili contributor compared the proportions of the Genshin Impact cast in gameplay against their promotional illustrations and reported differences of approximately:

- Tall male: **0.2 heads**.
- Medium male: **0.25 heads**.
- Medium female: **0.43 heads**.
- Tall female: **0.6 heads**.

The author also found variation within nominally identical body categories. ([bilibili.com](https://www.bilibili.com/video/BV1Kz4y137DK/?utm_source=openai))

The 2026 independent ModelMetrics analysis likewise reports that recent Genshin characters tend to have smaller proportional heads and thicker torsos than older models. Its November 27, 2026 Honkai: Star Rail analysis additionally identifies inconsistent scales among officially distributed MMD models. ([modelmetrics.net](https://modelmetrics.net/genshin-impact-measurements-1-0/?utm_source=openai))

Therefore:

> Measure the in-game appearance, use concept art for artistic direction, and validate the original model in the actual game camera.

Do not force the Blender model to match highly stylized promotional art in orthographic view and assume it will look correct in perspective.

---

# 3. Body proportions by game and sex

## 3.1 What each production is doing differently

| Reference | Principal design lesson for this project |
|---|---|
| **Genshin Impact** | Highly readable head and eye silhouettes, simplified facial volumes and carefully controlled lighting. Especially useful for phone-distance readability. |
| **Honkai: Star Rail** | More differentiation between adult male and female faces, particularly through chin length, nasal prominence and eye shape. Excellent reference for a mature romantic couple. |
| **Zenless Zone Zero** | Stronger silhouette differentiation, larger variations in mass distribution, prominent graphic shapes, dynamic hair and expressive poses. |
| **Wuthering Waves** | Longer apparent legs, smaller proportional heads and more sculptural facial construction, with carefully authored gradients and expression-dependent shadows. |
| **Blue Protocol** | Particularly valuable technical reference: controlled head-to-body scaling, eyelid topology, replaceable lash textures, edited normals, hair highlights and distance-dependent facial details. |
| **Tower of Fantasy** | Modular face/body construction and character customization; useful as a reference for designing parameters independently rather than scaling one finished mesh. |
| **Infinity Nikki** | Particularly strong reference for the relationship between the face, hairstyle silhouette, wardrobe layering, portrait camera and soft lighting. |
| **Arknights: Endfield** | More grounded proportions and material treatment, expressive idle stances, direction-dependent gaze and high-quality character-camera interaction. |

These are my artistic interpretations, informed by miHoYo's GDC 2021 presentation, Bandai Namco's CEDEC presentations, the Unreal Engine developer interviews with Kuro Games, Hotta and Infold, and the November 2025 Endfield developer interview. ([gdcvault.com](https://www.gdcvault.com/play/1027539?utm_source=openai))

I did not locate reliable published sex-specific vertex measurements for every requested game, particularly Blue Protocol, Tower of Fantasy and Infinity Nikki. Assigning precise shoulder ratios to those productions would be speculation.

For ** combine the facial maturity of Star Rail, the angle-resistant modelling principles of Arc System Works, the hair treatment of Blue Protocol and the mobile readability of Genshin, rather than reproducing the exact proportions of any one title.

## 3.2 Waist and hip measurements

There is surprisingly useful quantitative information here.

The independent ModelMetrics project published its Genshin Impact measurements on **July 3, 2026**, its Wuthering Waves measurements on **August 20, 2026**, and its Honkai: Star Rail measurements on **November 27, 2026**. Its Zenless Zone Zero table was updated on **December 2, 2026**.

The author uses closed Bézier curves in Blender to measure model perimeters, approximating obscured areas where necessary. These measurements are especially useful as **relative proportions**, not actual human dimensions. ([modelmetrics.net](https://modelmetrics.net/information/))

### Female character measurements

| Character | Height used | Waist circumference | Hip circumference | Waist/hip |
|---|---:|---:|---:|---:|
| Jean — Genshin | 165.6 cm | 47.1 cm | 81.0 cm | 0.581 |
| Raiden — Genshin | 168.1 cm | 47.7 cm | 82.2 cm | 0.580 |
| Yelan — Genshin | 167.5 cm | 47.9 cm | 84.2 cm | 0.569 |
| Clorinde — Genshin | 165.3 cm | 50.3 cm | 84.9 cm | 0.592 |
| Mavuika — Genshin | 169.5 cm | 50.9 cm | 89.1 cm | 0.571 |
| Grace — ZZZ | 170 cm | 49.3 cm | 91.4 cm | 0.539 |
| Evelyn — ZZZ | 173 cm | 49.9 cm | 86.3 cm | 0.578 |
| Yixuan — ZZZ | 172 cm | 49.5 cm | 87.9 cm | 0.563 |
| Zhu Yuan — ZZZ | 175 cm | 51.2 cm | 94.1 cm | 0.544 |

Sources: ModelMetrics' Genshin and ZZZ measurement tables, 2026. ([modelmetrics.net](https://modelmetrics.net/measurements/genshin/))

A separate measurement project on Bahamut used cross-sections of character models, later adding convex-hull perimeter calculations.

| Character | Waist | Hip | Derived waist/hip |
|---|---:|---:|---:|
| Changli — Wuthering Waves | 50.30 cm | 77.33 cm | 0.650 |
| Shorekeeper — Wuthering Waves | 49.88 cm | 77.74 cm | 0.642 |
| Zhezhi — Wuthering Waves | 47.76 cm | 73.20 cm | 0.652 |
| Black Swan — Star Rail | 54.43 cm | 83.63 cm | 0.651 |
| Acheron — Star Rail | 57.18 cm | 81.38 cm | 0.703 |
| Topaz — Star Rail | 51.00 cm | 79.69 cm | 0.640 |

Sources: Wuthering Waves thread updated November 20, 2025, and Star Rail thread edited June 15, 2025. The authors explicitly note clothing, absent body surfaces and model-scale limitations. ([forum.gamer.com.tw](https://forum.gamer.com.tw/C.php?bsn=74934&snA=3238&tnum=1))

### Male character measurements

A different Bahamut contributor estimated the following from Wuthering Waves screenshots in 2024, using a nominal 23 cm head as a scale reference.

| Character | Height estimate | Chest | Waist | Hip |
|---|---:|---:|---:|---:|
| Xiangli Yao | 173 cm | 86 cm | 73 cm | 88 cm |
| Aalto | 185 cm | 91 cm | 81 cm | 115 cm |

The resulting waist/hip ratios are 0.83 and 0.70 respectively. The second result is particularly susceptible to the volume of the trousers. The author also describes correcting a head measurement for the character's downward tilt, illustrating the limitations of screenshots. ([forum.gamer.com.tw](https://forum.gamer.com.tw/G2.php?bsn=74934&sn=746))

### What should actually be implemented?

I would **not** adopt the most exaggerated measurements above for a sweet, intimate Christmas village.

Instead, specify front widths and depth separately, because these directly control the generated geometry.

| Bare body measurement | Him | Her |
|---|---:|---:|
| Shoulder width, outer deltoids | 444 mm | 378 mm |
| Waist width | 272 mm | 232 mm |
| Waist depth | 204 mm | 166 mm |
| Hip width | 336 mm | 356 mm |
| Hip depth | 244 mm | 238 mm |
| Shoulder / hip width | 1.321 | 1.062 |
| Waist / hip width | 0.810 | 0.652 |
| Approx. elliptical waist / hip circumference | 0.820 | 0.668 |

These are **my proposed design targets**, not measurements attributed to a game. The last row is calculated from the recommended elliptical cross-sections. 

The important silhouette difference is that his shoulders establish a clear taper toward the waist, whereas her shoulders and hips are closer in width, with more of the shape change concentrated around the waist.

Avoid generating the female character by taking the male mesh and scaling X to 0.88 and Z to 0.94. That will also shrink her head, hands, neck, jaw and eye spacing in inappropriate ways.

## 3.3 Head width, shoulders and neck

An illustration reference from Ichi-Up gives a realistic male shoulder-width starting point of approximately 2.7 head widths. Anime stylization may deliberately narrow or widen this. Official VRoid documentation similarly exposes head and shoulder dimensions as separate controls. ([ichi-up.net](https://ichi-up.net/2017/090))

My recommended targets:

| Parameter | Him | Her |
|---|---:|---:|
| Bare head width, excluding ears | 166 mm | 164 mm |
| Widest cheek width | 154 mm | 152 mm |
| Shoulder width | 444 mm | 378 mm |
| Shoulder / bare head width | **2.67** | **2.30** |
| Main hair silhouette width | 211 mm | 214 mm |
| Shoulder / hair width | **2.10** | **1.77** |
| Mid-neck width | 102 mm | 84 mm |
| Mid-neck width / bare head width | 61.4% | 51.2% |
| Chin to suprasternal notch, vertical | 105 mm | 94 mm |
| Chin-to-notch / head height | 43.8% | 40.0% |

The last measurement is a repeatable modelling landmark, not the anatomical length of the cervical spine.

### Neck construction

Do not join the head and torso with a vertical cylinder.

Construct at least four cross-section rings:

1. Under the skull, behind the jaw.
2. Upper neck, with a slight forward inclination.
3. Narrowest mid-neck.
4. Flared base entering the clavicles and trapezius.

Suggested front widths in millimetres:

```python
NECK_RINGS = {
    # (height above floor, width, depth)
    'M': [
        (1.598, 0.112, 0.113),
        (1.553, 0.104, 0.106),
        (1.508, 0.102, 0.102),
        (1.455, 0.137, 0.119),
    ],
    'F': [
        (1.500, 0.095, 0.102),
        (1.460, 0.088, 0.095),
        (1.418, 0.084, 0.089),
        (1.371, 0.116, 0.105),
    ],
}
```

Blend the upper ring into the skull rather than leaving it as a visible intersection. The back of the neck should attach substantially higher than the front.

A narrow neck with a round, oversized head sitting directly on top frequently produces the mannequin appearance the owner is trying to eliminate.

## 3.4 Legs, torso, hands and feet

Japanese illustration teaching references commonly use approximately half the height for the crotch, half the inseam for the knee, the hairline-to-chin distance for the hand, and approximately one head length for the foot. These are guides rather than fixed biological rules. ([clipstudio.net](https://www.clipstudio.net/oekaki/archives/153345))

For the couple, use slightly elongated legs without moving into fashion-illustration extremes.

| Parameter | Him | Her |
|---|---:|---:|
| Floor to crotch | 914 mm | 875 mm |
| Inseam / height | 50.8% | 51.5% |
| Crown to crotch | 886 mm | 825 mm |
| Inseam / crown-to-crotch | 1.032 | 1.061 |
| Neck notch to crotch | 541 mm | 496 mm |
| Inseam / notch-to-crotch | 1.69 | 1.76 |
| Floor to knee centre | 505 mm | 478 mm |
| Upper arm length | 295 mm | 282 mm |
| Forearm length | 252 mm | 237 mm |
| Hand length | 185 mm | 172 mm |
| Hand width across palm | 83 mm | 74 mm |
| Foot length | 258 mm | 240 mm |
| Forefoot width | 98 mm | 88 mm |
| Hand / head height | 0.771 | 0.732 |
| Foot / head height | 1.075 | 1.021 |

Pay attention to the hands. They are important in a couple game because of waving, holding hands, picking up presents and other interactions.

I would not make them extremely tiny just because the characters are anime-styled.

For the shoes, allow approximately 8–12 mm additional width and 12–22 mm additional toe length beyond the underlying foot, depending on the boot design. Account for sole thickness separately in locomotion and ground-contact calculations.

---

# 4. FACE — the most important part of the redesign

## 4.1 The strongest modelling reference I found

The most directly relevant technical source is Arc System Works lead modeller and technical artist Junya C. Motomura's presentation on anime character modelling.

Originally presented in 2018, the material was republished through the official ASW Academy in 2025. Part 3, specifically about eyes and the facial contour in three-quarter view, was published on **May 21, 2025**. ([arcsystemworks.jp](https://www.arcsystemworks.jp/movie/movie-29905/))

Its slide deck addresses essentially the exact complaint in this project: a model that resembles an anime drawing from straight ahead but becomes strange when rotated.

Particularly important slides:

| Slides | Lesson |
|---|---|
| 29–35 | Prioritize the three-quarter view; construct a dedicated cheek contour. |
| 36–39 | Recess the mouth corners and preserve their thickness. |
| 40–47 | Give the eye area actual depth; move the outer eye corner backward rather than rotating the entire eye plane. |
| 48–57 | Separate the frontal face outline from the rearward jaw contour. |
| 61 onward | Decouple shading normals from the actual mesh shape. |

The presenter explicitly illustrates the failure that occurs when an artist compresses an entire head in depth to correct a wide three-quarter view: the result loses volume and resembles a mask. ([slideshare.net](https://www.slideshare.net/slideshow/guilty-gear-xrdtips-124324946/124324946))

**This is the first source I would give to the person rewriting the Blender generator.**

Do not start by changing the shader. Start by repairing the shape of the head under unlit, neutral rendering.

---

## 4.2 Why so many procedural anime faces look wrong

Without the current GLB or screenshots, I cannot diagnose the existing characters specifically. These are the first failure modes I would inspect.

| Symptom | Likely construction problem | Correction |
|---|---|---|
| Permanently surprised | Circular openings, entire iris visible | Flatten upper eyelid; crop iris with upper lid |
| Blank, vacant stare | Tiny iris, centred pupil with excessive white surrounding it | Increase iris coverage and add deliberate gaze direction |
| Eyes look pasted on | Perfectly flat eye cards outside the head | Recess eye whites and construct eyelid rims |
| Face looks like a doll | Spherical cheeks and minimal jaw construction | Introduce cheekbone, jaw and chin landmarks |
| Face resembles a mask | Face compressed in depth | Restore facial projection and rearward jaw geometry |
| Face looks like a Western cartoon | Round protruding nose, spherical eyeballs, thick outlined lips | Simplify frontal nose and lip representation |
| Face looks much younger than intended | Large round eyes, very low nose and tiny chin combined with a large head | Lengthen lower face slightly and reduce eye height |
| Angry or creepy neutral expression | Brows intersect the upper lash or sharply descend toward the nose | Raise and relax brows; shape the inner brow separately |
| Male and female look like siblings | Same face scaled uniformly | Change eyelid geometry, jaw taper, nose projection, brow and lower-face proportions |
| Looks good in Blender but bad on the phone | Face too small in pixels; excessive outlines and bloom | Tune projected size and simplify features at distance |

The most damaging combination is a large spherical cranium, two circular eye discs, a protruding cone nose and a flat mouth line.

Adding more texture resolution will not solve that combination.

---

## 4.3 Evidence on anime eye size and facial proportion

A 2019 study in *Symmetry* comparing 100 American and Japanese cartoon-character faces found that, relative to its human reference measurements, the Japanese sample had approximately:

- **2.7×** the vertical eyelid separation.
- **3.4×** the eye area.
- Approximately **1.6× narrower** nose width.
- Sharper chin geometry and reduced lower-face dimensions.

The study concerns cartoon drawings, not game meshes, but supports the importance of eye height and controlled nose depiction. ([mdpi.com](https://www.mdpi.com/2073-8994/11/5/664))

An earlier 2010 *Perception* study by Chen, Russell, Nakayama and Livingstone measured the faces in an animated series and compared them with live-action characters. Its reported average vertical eye/head ratios were **0.18 versus 0.05 for female characters**, and **0.11 versus 0.04 for male characters**. The animated sample was small and much more exaggerated than the adult game style proposed here. ([livingstone.hms.harvard.edu](https://livingstone.hms.harvard.edu/sites/livingstone.hms.harvard.edu/files/publications/2010%20-%20Chen%2C%20Russell%2C%20Nakayama%20and%20Livingstone%2C%20Crossing%20the%20uncanny%20valley%2C%20Perception.pdf#page=4))

Japanese illustration guidance also places the two eyes approximately one eye-width apart and explains that lowering the eyes relative to the cranium produces a younger impression. ([ichi-up.net](https://ichi-up.net/2017/084))

For a game like this, I recommend a more restrained interpretation than traditional exaggerated TV anime.

---

## 4.4 Recommended face dimensions

All percentages below use the **bare skull crown to chin**, except where explicitly labelled otherwise.

Measure vertically downward from the crown:

```text
0.00  Skull crown
  |
  |    Forehead and hairline
  |
0.48  Approximate brow region
  |
0.57  Male eye centre
0.59  Female eye centre
  |
0.76  Nose tip region
  |
0.86  Mouth seam
  |
1.00  Chin
```

### Numeric design targets

| Feature | Him | Her |
|---|---:|---:|
| Skull crown to chin | 240 mm | 235 mm |
| Skull width | 166 mm | 164 mm |
| Face width across cheeks | 154 mm | 152 mm |
| Eye centre below crown | 136 mm | 139 mm |
| Eye line / head height | **56.7%** | **59.1%** |
| Eye line including proposed crown hair | 60.3% | 62.4% |
| One eye opening width | **39 mm** | **42 mm** |
| Maximum neutral opening height | **14 mm** | **19 mm** |
| Eye width / face width | 25.3% | 27.6% |
| Eye height / head height | 5.8% | 8.1% |
| Opening width / height | 2.79 | 2.21 |
| Inner-corner gap | **35 mm** | **34 mm** |
| Gap / one eye width | 0.90 | 0.81 |
| Eye centre-to-centre distance | 74 mm | 76 mm |
| Iris full width | 20 mm | 24 mm |
| Iris full height | 18 mm | 23 mm |
| Iris width / opening width | 51.3% | 57.1% |
| Iris height / opening height | 129% | 121% |
| Eyebrow centre above eye | 21 mm | 23 mm |
| Neutral mouth width | 38 mm | 34 mm |
| Mouth / cheek width | 24.7% | 22.4% |
| Nose tip below crown | 183 mm | 181 mm |
| Nose line / head height | 76.3% | 77.0% |
| Mouth below crown | 205 mm | 203 mm |
| Mouth line / head height | 85.4% | 86.4% |
| Mouth-to-chin distance | 35 mm | 32 mm |
| Ear length | 62 mm | 58 mm |

These are deliberately precise **implementation targets**, synthesized from the references and artistic objectives. They are not claimed to be extracted production dimensions from HoYoverse or Kuro.

### The most important constraint: the iris must be larger than the eye opening vertically

In the proposed neutral expressions:

- His iris is 18 mm high behind a 14 mm opening.
- Her iris is 23 mm high behind a 19 mm opening.

Approximately 4 mm of iris is hidden by the lids in either case. Set the iris centre about 1 mm above the opening centre so that the upper lid normally hides more than the lower lid.

This avoids the classic frightened expression caused by a fully visible circular iris surrounded by white.

For a deliberately surprised expression, the model may expose more of the iris through a shape key. It should not be the neutral state.

---

# 5. Constructing the eyes correctly

## 5.1 Use a hybrid geometric and painted eye system

The official VRoid face editor separates the iris, eye highlights, sclera, eyelid, eyeliner, eyelashes, eyebrows and other face components. This is a useful architecture for a procedural character generator. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/4406164546969-How-to-edit-faces))

Artist Kellie Lautier describes constructing an anime-inspired eye using a recessed cavity, enlarged eye-white area and separate iris geometry in her ArtStation work-in-progress breakdown. ([klautier.artstation.com](https://klautier.artstation.com/blog))

A November 3, 2024 Blender rigging breakdown by Sora Nakao also specifically discusses how an anime-style flat iris can penetrate the eyelash when moved with standard spherical eye-rig assumptions, and how a depth adjustment can correct it. ([note.com](https://note.com/nakao_sora/n/n3d5c3f8eff5e))

For the Christmas village, use this structure:

```text
Head
├── FaceSkin
│   ├── Eyelid opening topology
│   ├── Nose geometry
│   ├── Mouth seam and mouth interior
│   └── Ear geometry
├── Eye_L / Eye_R
│   ├── Recessed shallow sclera
│   ├── Painted iris and pupil
│   ├── Main catchlight
│   └── Secondary catchlight, close LOD only
├── UpperLash_L / UpperLash_R
├── LowerLash accents
├── Brow_L / Brow_R
└── Hair
    ├── Scalp fill
    ├── Main masses
    ├── Fringe
    └── Accent locks
```

This describes logical components. They do not all need separate draw calls.

### Recommended construction

| Component | Implementation |
|---|---|
| Sclera | Shallow curved surface behind a real eyelid opening |
| Iris | Painted on curved patch through UVs, or a slightly curved movable patch |
| Pupil | Painted into the iris texture |
| Main highlight | Painted, with optional modest view-dependent offset |
| Upper lash | Tapered mesh ribbon, optionally textured |
| Lower lash | Short painted or geometric accents, not a full enclosing line |
| Eyebrows | Separate tapered, face-conforming strips |
| Lid fold | Subtle texture or short thin line |
| Tear duct | Minimal warm accent at portrait distance |

I prefer UV-controlled iris motion on the sclera surface for this mobile project because it eliminates a significant class of mesh-penetration bugs.

## 5.2 Do not use perfectly circular eye sockets

Create almond-like apertures with a relatively straight inner upper lid, a controlled upper arch, a sharper outer corner and a much lighter lower contour.

Recommended initial control points, normalized to an eye opening running from the inner corner `u = 0` to outer corner `u = 1`:

```python
# y is vertical offset in units of maximum eye-opening height.
# Artistic starting values; interpolate with Bezier curves.

MALE_UPPER = [
    (0.00, 0.00),
    (0.18, 0.31),
    (0.43, 0.48),
    (0.70, 0.54),
    (0.88, 0.40),
    (1.00, 0.14),
]

MALE_LOWER = [
    (0.00, 0.00),
    (0.22,-0.31),
    (0.50,-0.46),
    (0.76,-0.28),
    (1.00, 0.14),
]

FEMALE_UPPER = [
    (0.00, 0.00),
    (0.18, 0.36),
    (0.43, 0.56),
    (0.65, 0.57),
    (0.85, 0.39),
    (1.00, 0.09),
]

FEMALE_LOWER = [
    (0.00, 0.00),
    (0.22,-0.29),
    (0.50,-0.43),
    (0.77,-0.29),
    (1.00, 0.09),
]
```

Normalize the sampled aperture to the target maximum opening height after interpolation. The control points above specify shape, not an exact polynomial guarantee of the final height.

Generate the second eye by mirroring the geometry and correcting winding and normal orientation.

### Small but important stylistic differences

| Property | Him | Her |
|---|---:|---:|
| Outer corner above inner corner | 2.0 mm | 1.7 mm |
| Main upper lash thickness | 1.6–2.5 mm | 2.0–3.2 mm |
| Outer lash extension | 2–3 mm | 3–5 mm |
| Eyebrow thickest point | 4.0–5.5 mm | 2.8–4.2 mm |
| Eyebrow length | 43–47 mm | 41–45 mm |
| Lower lash visible coverage | 20–35% | 25–45% |

Do not make the upper and lower eyelids equally dark.

A full black outline surrounding the eye creates a sticker-like appearance. The upper lash should carry most of the visual weight.

## 5.3 Eye depth and the three-quarter view

The Arc System Works presentation warns against simply angling an entire flat eye plane because it creates abnormal results in profile and from below. The recommended alternative is to push the **outer corner specifically** behind the inner corner, retaining appropriate volume through the central eye area. ([slideshare.net](https://www.slideshare.net/slideshow/guilty-gear-xrdtips-124324946/124324946))

Suggested depth profile, measured relative to the front of the central eye surface:

| Horizontal eye location | Depth relative to eye centre |
|---|---:|
| Inner corner | +1 mm |
| Inner quarter | +0.5 mm |
| Eye centre | 0 mm |
| Outer quarter | −3 mm |
| Outer corner | −9 mm |

Positive means toward the viewer in a frontal view.

A simple continuous approximation is:

```python
def eye_depth(u: float) -> float:
    # Metres; u=0 inner canthus, u=1 outer canthus.
    return 0.001 * (1.0 - 2.0 * u) - 0.008 * max(
        0.0, 2.0 * u - 1.0
    ) ** 2
```

Use this to guide the central horizontal eye curve, then build the upper and lower eyelids around it.

The sclera should sit approximately 1–2 mm behind the eyelid edge at the aperture boundary, with sufficient excess surface behind the skin to survive blinking and gaze motion.

### Rotation acceptance test

At roughly 45° head yaw, the far eye should appear significantly narrower than the near eye.

For a simplified projected eye chord with width `w` and front-to-back difference `d`, the approximate far/near width ratio is:

```text
(w cos θ − d sin θ) / (w cos θ + d sin θ)
```

With a 39 mm eye and 10 mm differential depth, this gives approximately **0.59 at 45°** before considering occlusion and perspective.

Use that as a geometric sanity check, not a law for every camera:

- Frontal: far/near width ratio approximately 1.00.
- 30°: target approximately 0.70–0.85.
- 45°: target approximately 0.50–0.75.
- 60°: far eye becoming substantially occluded.
- 80–90°: far eye should disappear behind the head.

Do not billboard both eyes toward the camera. It will become very obvious when one player circles the other.

## 5.4 Eye textures

For black-haired original characters, I would use dark brown irises with slightly different warm accents rather than pure black irises.

Example palette, specified as sRGB artist colours:

| Layer | Him | Her |
|---|---|---|
| Outer iris ring | `#241C25` | `#302027` |
| Upper iris | `#382A32` | `#4A2D32` |
| Middle iris | `#664334` | `#855042` |
| Lower gradient | `#AB7651` | `#C58B63` |
| Pupil | `#160F19` | `#21131E` |
| Eye white | `#F7ECE8` | `#FFF2ED` |
| Upper sclera shadow | `#C9BAC4` | `#D8C3CB` |
| Main highlight | `#FFF7ED` | `#FFF7EE` |

Suggested texture design:

- Upper 30–40% of the iris darker.
- Dark outer border approximately 6–10% of iris width.
- Pupil width approximately 34–45% of iris width.
- Main highlight approximately 12–18% of iris width.
- Optional smaller highlight approximately 5–8% of iris width.
- Preserve a dark upper band under the lashes.
- Keep the highlights off the bloom extraction path unless explicitly desired.

A highly detailed iris that turns into a white glowing dot under the Christmas tree is a failed eye design.

---

# 6. Noses, mouths, cheekbones, jaw and ears

## 6.1 Nose: almost invisible from the front, convincing from the side

A common misconception is that anime characters have no nose geometry.

What they usually lack is **realistic frontal nose shading**. Those are different things.

Bandai Namco's Blue Protocol rendering presentation specifically describes author-edited facial normals that suppress normal geometric nose shadows, while retaining the geometry itself. ([4gamer.net](https://www.4gamer.net/games/467/G046741/20210826001/))

The model should have:

- A smooth bridge beginning between the brows.
- A restrained nasal ridge.
- A small but definite profile tip.
- A smooth transition back toward the upper lip.
- No obligatory black nostril holes in a frontal view.

### Proposed dimensions

| Feature | Him | Her |
|---|---:|---:|
| Nose tip projection ahead of eye surface | 18 mm | 14 mm |
| Nose bridge projection at eye height | 4–6 mm | 3–5 mm |
| Nasal base geometric width | 24–27 mm | 20–24 mm |
| Visible frontal nose mark | 5–8 mm | 3–6 mm |
| Nose-to-mouth vertical distance | 22 mm | 22 mm |
| Mouth-to-chin vertical distance | 35 mm | 32 mm |

The nose mark can be a subtle painted, directionally shaded wedge or short line. Do not outline the entire nose through the inverted hull.

From a profile view, the nose should remain readable even when the material is replaced by a completely black silhouette.

## 6.2 Mouth construction

Use an actual mouth seam and a small cavity. The neutral expression should be quiet and relaxed, with the lips indicated rather than realistically sculpted.

| Parameter | Him | Her |
|---|---:|---:|
| Neutral width | 38 mm | 34 mm |
| Small smile width | 43–45 mm | 39–42 mm |
| Mouth corner recession from centre | 4–6 mm | 3–5 mm |
| Neutral corner elevation | 0.5–1.0 mm | 0.8–1.5 mm |
| Smile corner elevation | 3–5 mm | 3–5 mm |
| Neutral stroke thickness | 0.8–1.3 mm | 0.7–1.2 mm |
| Open talking height | 5–10 mm | 5–10 mm |

Arc System Works specifically recommends introducing depth at the corners of the mouth and avoiding a topology in which every mouth edge converges into a single corner vertex. This helps the three-quarter expression and the deformation of the open mouth. ([slideshare.net](https://www.slideshare.net/slideshow/guilty-gear-xrdtips-124324946/124324946))

Implement the mouth as:

```text
Upper lip support loop
         ↓
Upper seam vertices
Small inner mouth surface
Lower seam vertices
         ↓
Lower lip support loop
```

The mouth can appear to be a single thin line when closed while still deforming properly during conversation.

For WebRTC voice chat, I would implement a small audio-amplitude-driven talking shape, mixed with the selected expression, instead of attempting realistic lip simulation.

## 6.3 Cheek and jaw construction: how to eliminate the mask look

This is probably the most important **mesh-level** change in the entire report.

The head cannot be produced convincingly by simply building a series of horizontal elliptical rings and connecting them. Ellipses are useful for the cranium, but the lower face needs an independently controlled front silhouette and rear jaw contour.

The Arc System Works breakdown explains that the front-facing contour should be defined farther forward than the jaw line. The rearward jaw can then be narrowed to improve the three-quarter view without flattening the entire face. ([slideshare.net](https://www.slideshare.net/slideshow/guilty-gear-xrdtips-124324946/124324946))

### Bad construction

```text
Top view:

       __________
     /            \
    |              |
    |              |
     \____________/
        Flat front
```

### Better construction

```text
Top view:

        Back of skull
          ________
        /          \
       /            \
      |              |
       \            /
        \          /   ← separate rear jaw
         \  ____  /
          \/    \/    ← soft cheek transition
            /\        ← small nasal projection

             Front
```

The diagram is conceptual. The precise controls follow below.

### Proposed frontal width envelope

`q` is the normalized distance below the skull crown. Width excludes ears and hair.

| q | Region | Him | Her |
|---:|---|---:|---:|
| 0.00 | Crown point | 0 mm | 0 mm |
| 0.08 | Upper cranium | 102 mm | 102 mm |
| 0.20 | Upper skull | 148 mm | 148 mm |
| 0.35 | Maximum skull width | 166 mm | 164 mm |
| 0.48 | Temple | 158 mm | 157 mm |
| 0.58 | Eye region | 150 mm | 149 mm |
| 0.66 | Upper cheek | 154 mm | 152 mm |
| 0.72 | Lower cheek | 145 mm | 144 mm |
| 0.80 | Jaw transition | 125 mm | 119 mm |
| 0.86 | Mouth region | 103 mm | 95 mm |
| 0.92 | Lower jaw | 73 mm | 64 mm |
| 0.97 | Chin pad | 37 mm | 31 mm |
| 1.00 | Chin terminal point | 0 mm | 0 mm |

A practical Blender generator can interpolate this table with a shape-preserving cubic spline.

Do not make the entire cross-section elliptical simply because you have the width at each height. Each ring should also include shape controls for:

- Central facial projection.
- Eye recess.
- Front cheek ridge.
- Side cheek plane.
- Rear mandibular contour.
- Back of skull.

Use at least 24–32 circumferential segments as an initial control cage, with additional topology around the eyes, lips and jaw.

### Proposed profile depth envelope

Here, `D = 0` means the central surface of the eyes, and positive means forward. These are artistic construction targets in millimetres.

| Landmark | Him D | Her D |
|---|---:|---:|
| Forehead above brows | +4 | +5 |
| Glabella | +6 | +5 |
| Eye surface | 0 | 0 |
| Nose bridge | +5 | +4 |
| Nose tip | **+18** | **+14** |
| Nose underside | +9 | +7 |
| Upper lip | +7 | +6 |
| Mouth seam | +5 | +4 |
| Lower lip | +6 | +5 |
| Chin pad | +5 | +2 |
| Underside of chin | −8 | −9 |
| Ear attachment centre | −80 | −77 |
| Rear skull | −187 | −182 |

This profile creates a subtle facial wave instead of a flat plane or protruding muzzle.

### Three-quarter-view checks

Rotate the model to 30°, 45° and 60° and verify:

1. The forehead transitions into the nasal bridge without a sharp staircase.
2. The near cheek is gently convex.
3. The far cheek flows into the chin without a rectangular corner.
4. The lower jaw is narrower behind the cheek ridge.
5. The mouth curves around the face instead of remaining a straight horizontal sticker.
6. The chin does not look like a needle.
7. The far eye becomes narrower as expected.
8. The visible width of the face does not suddenly expand at 45°.

There should be three distinct readable shapes: **cheek, jaw and chin**, not one continuous egg.

## 6.4 Ear placement

The ears are an important depth reference in profile, even if mostly covered by black hair.

Japanese illustration guidance places the ears around the eye region and emphasizes their apparent movement relative to the eye line when the head tilts. ([ichi-up.net](https://ichi-up.net/2024_baesakuga_01))

Recommended landmarks:

| Ear landmark | Him Z | Her Z |
|---|---:|---:|
| Top | 1.682 m | 1.578 m |
| Centre | 1.651 m | 1.549 m |
| Bottom | 1.620 m | 1.520 m |
| Outermost X | ±0.091 m | ±0.088 m |

Model the outer helix, an inner depression and a simplified lobe. Avoid modelling every fold of a realistic human ear. Keep a small warm colour variation inside the ear and preserve the outer contour.

---

# 7. Face topology and expressions

## 7.1 Recommended topology budget

The following is a starting budget for this project, not a measurement of the referenced games.

| Geometry | LOD0 triangles | Gameplay LOD triangles |
|---|---:|---:|
| Head and ears | 4,000–6,000 | 2,500–4,000 |
| Eyes, lashes and eyebrows | 800–1,600 | 400–900 |
| Mouth interior | 200–500 | 100–250 |
| Hair | 7,000–12,000 | 4,000–7,000 |
| Body and hands | 7,000–11,000 | 4,000–7,000 |
| Winter outfit and shoes | 8,000–14,000 | 5,000–8,000 |
| **Total per character** | **27,000–45,100** | **16,000–27,150** |

The final budget should be decided through GPU profiling on the couple's actual phones, especially since two characters, inverted-hull outlines, the village and bloom will be visible concurrently.

I would spend considerably more geometry on the cheek silhouette and eyelids before adding decorative clothing buttons.

### Local topology targets

- Eye-opening perimeter: 28–36 vertices per eye.
- Surrounding lid loops: 3–5.
- Mouth seam: 20–28 vertices around the opening.
- Surrounding mouth loops: 3–4.
- Nose bridge: at least 5–7 longitudinal landmark levels.
- Chin: several short segments across the terminal contour, not one triangle.
- Ear: approximately 150–300 triangles each at LOD0.
- Keep high-valence poles away from the eyelid margins, lip corners and visible cheek curve.

Use quads in the editable Blender source where deformation matters. Inspect the actual triangulated export; an attractive quad cage does not guarantee attractive runtime triangles.

## 7.2 Expression system

Kuro Games' May 21, 2024 Unreal Engine interview states that Wuthering Waves transitioned from purely skeletal facial animation to a blendshape-based expression library. Kuro also introduced special facial shadow textures for particular lighting and emotional situations. ([unrealengine.com](https://www.unrealengine.com/developer-interviews/exploring-the-post-apocalyptic-charm-of-asg-open-worlds-in-wuthering-waves?lang=en))

Blue Protocol took a different approach. Its CEDEC material describes approximately **150 facial bones, 25 expression categories, four eye variants and six mouth variants** per base expression configuration. Its eyelids respond to gaze, and additional eyelid edges were introduced to prevent texture distortion. ([gamer.ne.jp](https://www.gamer.ne.jp/news/202108250011/))

The Christmas project does not need 150 facial bones.

I recommend **14–18 authored shape keys** plus an eye-gaze controller:

```text
Basis
Blink_L
Blink_R
EyeSmile_L
EyeSmile_R
EyeWide_L
EyeWide_R
BrowUp_L
BrowUp_R
BrowConcern_L
BrowConcern_R
Smile
SmileWide
MouthOpen
MouthSmallO
MouthSad
CheekLift
```

Use the resulting combinations to make a small set of recognizable expressions:

| Expression | Shape-key weights, starting values |
|---|---|
| Neutral | Smile 0.08, CheekLift 0.03 |
| Looking at partner | Smile 0.30, CheekLift 0.12, EyeSmile 0.10 |
| Happy | Smile 0.75, CheekLift 0.35, EyeSmile 0.30 |
| Laughing | SmileWide 0.80, MouthOpen 0.40, EyeSmile 0.70 |
| Surprised by gift | EyeWide 0.65, BrowUp 0.55, MouthSmallO 0.45 |
| Speaking | MouthOpen 0.05–0.55, mixed with current mood |

For the default pose, a very small positive smile is appropriate. Avoid a permanently open mouth or strong grin.

### Blinking

Suggested initial timing:

- Interval: randomized between 2.8 and 6.0 seconds.
- Closing: 65–90 ms.
- Closed: 25–55 ms.
- Opening: 90–130 ms.
- Occasional double blink: approximately 8–12% probability.

The upper lid should travel most of the distance, with a smaller movement of the lower lid. The lash rim must follow the lid deformation exactly.

Use different random seeds for the two characters.

---

# 8. Face normals, SDF shadows and outlines

## 8.1 What is confirmed versus reconstructed

It is important to distinguish publisher disclosures from community shader reconstructions.

| Source | Confirmed information |
|---|---|
| miHoYo, GDC, July 2021 | Dynamic facial lightmap, separately controlled character/environment rendering and art-directed shadow behaviour. ([tajourney.games](https://tajourney.games/wp-content/uploads/2023/02/2023021315023060.pdf#page=16)) |
| Bandai Namco, CEDEC, August 2021 | Separate geometric and artist-adjusted normals, simplified directional facial shadows and selective lighting. ([cedil.cesa.or.jp](https://cedil.cesa.or.jp/cedil_sessions/view/2389)) |
| Kuro Games, May 2024 | Authored base gradients, mask textures, controlled lighting, blendshapes and specialized facial shadow textures. ([unrealengine.com](https://www.unrealengine.com/developer-interviews/exploring-the-post-apocalyptic-charm-of-asg-open-worlds-in-wuthering-waves?lang=en)) |
| Vertex Arcade, October 3, 2026 | Kuro-sponsored analysis of supplied Wuthering Waves character materials, including custom normals, SDF face shading, outlines, eye visibility through hair and shape keys. ([youtube.com](https://www.youtube.com/watch?v=ikn2o6ThIxk)) |
| Star Rail community shader implementations | Reproductions employing directional face maps, stencil passes, adjustable hair visibility and secondary normal data; not official engine source. ([qiita.com](https://qiita.com/metaaa/items/c8968257e40dcfb7d0d8)) |

The October 2026 Vertex Arcade video is an especially valuable recent source for the implementer. Relevant sections are **01:05 face shading, 04:18 outlines, 10:56 eyes through hair, 11:55 shape keys and 13:51 rigging**. ([youtube.com](https://www.youtube.com/watch?v=ikn2o6ThIxk))

## 8.2 Flatten the shading, not the face

Keep the geometric profile described above.

Create a secondary smooth normal field based on a simplified facial volume. The goal is to remove shading discontinuities caused by nose details, eyelid topology and mouth loops.

A robust setup is:

1. Duplicate or construct a simple smooth head proxy.
2. Remove nose and eyelid details from the proxy.
3. Transfer normals from that proxy to the facial skin.
4. Blend toward the proxy on the cheeks and forehead.
5. Preserve stronger geometric normals at the ears, jaw underside and silhouette.
6. Use a different smooth normal field for the outline hull if necessary.

Blender 5.1's Normal Edit and Data Transfer modifiers support custom normal workflows. The mesh API also supports assigning split custom normals directly. ([docs.blender.org](https://docs.blender.org/manual/en/5.1/modeling/modifiers/modify/data_transfer.html))

### Example Blender normal-generation function

The following is a simple procedural alternative to transferring from a proxy. It assumes the local character faces Blender `−Y`, and that the caller supplies an appropriate head centre and a facial vertex-group weight.

```python
from mathutils import Vector

def apply_face_normals(obj, center, radii, group_name='FaceSmooth'):
    mesh = obj.data
    mesh.update()

    c = Vector(center)
    rx, ry, rz = radii
    group = obj.vertex_groups[group_name]
    normals = []

    for v in mesh.vertices:
        w = next((g.weight for g in v.groups
                  if g.group == group.index), 0.0)

        if w <= 0.0:
            normals.append((0.0, 0.0, 0.0))
            continue

        p = v.co - c
        proxy = Vector((
            p.x / (rx * rx),
            p.y / (ry * ry),
            p.z / (rz * rz),
        )).normalized()

        # Suppress excessive vertical changes on the face.
        proxy.z *= 0.35
        proxy.normalize()

        result = v.normal.lerp(proxy, min(1.0, 0.85 * w))
        normals.append(tuple(result.normalized()))

    mesh.normals_split_custom_set_from_vertices(normals)
    mesh.update()
```

Use the smooth face normals primarily for broad shading and secondary lighting. The main facial shadow should come from the authored face map.

Do not simply force every vertex normal to face forward. That will remove useful silhouette information and can produce poor rim lighting.

## 8.3 Author a real directional facial shadow map

An SDF face-shadow workflow typically starts with artist-defined shadow masks at different light azimuths. The masks are converted into distance fields and interpolated into a threshold texture. A runtime shader compares the current light direction against the stored threshold.

A 2024 Star Rail reconstruction describes this approach and its horizontal-light limitation. A 2026 Blender community workflow demonstrates generating eight exposure masks and combining them into a single map. ([qiita.com](https://qiita.com/metaaa/items/c8968257e40dcfb7d0d8))

Suggested production settings:

| Parameter | Recommended starting point |
|---|---|
| Texture resolution | 512×512 per distinct face shape |
| Authoring precision | 16-bit grayscale |
| Runtime precision | 8-bit single channel initially; compare against higher precision |
| Light angles | 0°, 30°, 55°, 75°, 90°, 110°, 135°, 180° |
| UV layout | Dedicated, symmetrical face UVs |
| Filtering | Linear, with edge anti-aliasing |
| Colour space | Non-colour data |
| Transition control | Approximately 0.006–0.015 in normalized angle space |

The map must use a consistent convention. In the shader below, each texel stores the normalized **angle at which the region enters shadow**, with `0` corresponding to frontal light and `1` to rear light.

### GLSL ES 3.0 example for Three.js

```glsl
uniform sampler2D uFaceThreshold;
uniform vec3 uHeadForward;
uniform vec3 uHeadRight;
uniform vec3 uLightDir;

float faceLight(vec2 uv) {
    // All vectors in the same space.
    // uLightDir points FROM the character TO the light.
    vec3 L = normalize(uLightDir);
    vec3 F = normalize(uHeadForward);
    vec3 R = normalize(uHeadRight);

    vec2 localLight = vec2(dot(L, R), dot(L, F));
    float horizontal = length(localLight);

    float front = horizontal > 0.0001
        ? localLight.y / horizontal
        : 1.0;

    float angle01 = acos(clamp(front, -1.0, 1.0))
                    / 3.14159265;

    // Assumes the authored map receives light from +R.
    vec2 mirrored = vec2(1.0 - uv.x, uv.y);
    float a = texture(uFaceThreshold, uv).r;
    float b = texture(uFaceThreshold, mirrored).r;

    float side = smoothstep(-0.035, 0.035, localLight.x);
    float threshold = mix(b, a, side);

    float delta = threshold - angle01;
    float aa = max(0.006, 0.75 * fwidth(delta));
    float lit = smoothstep(-aa, aa, delta);

    // Avoid unstable left/right flips for overhead light.
    return mix(1.0, lit, smoothstep(0.04, 0.18, horizontal));
}
```

```ts
faceThreshold.colorSpace = THREE.NoColorSpace;
faceThreshold.wrapS = THREE.ClampToEdgeWrapping;
faceThreshold.wrapT = THREE.ClampToEdgeWrapping;
```

Three.js distinguishes colour textures from data textures; the latter must not undergo sRGB colour correction. ([threejs.org](https://threejs.org/manual/pages/color-management.html))

The shader above is an original implementation of the general technique. It is not a reproduction of a commercial game's shader.

### Important implementation details

- Update the head basis after animation, not just after character-root rotation.
- Confirm whether your exported face UVs require flipping.
- If your baker uses cosine-normalized thresholds instead of angle-normalized thresholds, change the runtime comparison accordingly.
- A single threshold texture assumes approximately monotonic shadow growth across the authored angles. Use additional masks or channels for effects that violate this assumption.
- Horizontal SDF alone cannot correctly describe strong overhead or under-lighting. Add separate directional masks when necessary.
- Keep facial shadow maps separate from ordinary ambient occlusion and texture colour.

In the village, use one art-directed primary light for facial shadow orientation. The thousands of tree lights should contribute warm colour and highlights, not produce dozens of competing facial shadow boundaries.

Blue Protocol's 2020 presentation describes a deliberately brighter approximately **7:3 light/shadow balance**, and reducing the lighting-angle influence on skin by **50%** to suppress undesirable overhead facial shadows. Those are useful precedents for deliberately nonphysical character lighting. ([game.watch.impress.co.jp](https://game.watch.impress.co.jp/docs/news/1275034.html))

## 8.4 Outlines

For the existing inverted-hull renderer, use variable thickness and selective suppression.

| Region | Proposed outline thickness at 720 px render height |
|---|---:|
| Hair outer silhouette | 1.4–2.0 px |
| Body and clothes | 1.1–1.7 px |
| Jaw and chin | 0.8–1.3 px |
| Ear | 0.6–1.0 px |
| Internal hair lines | 0.4–0.9 px |
| Nose bridge | 0 px |
| Eyelid interior | 0 px; use the authored lash instead |
| Lip interior | 0 px; use the mouth material |

Scale the outline with the actual render-target height and projected character size. Fade unnecessary internal details before they become unstable subpixel lines.

Blue Protocol's CEDEC presentation describes selectively applying hull-based outlines in difficult areas including the chin, mouth, ears and hair, while relying on other techniques elsewhere. ArtStation artist Juan Salice also describes excluding the facial area from rim and outline effects that would otherwise interact incorrectly with edited normals. ([cgworld.jp](https://cgworld.jp/feature/202011-cedec2020-bluep.html))

For this project, the outline needs its own geometric or smoothed extrusion normals. Using flattened lighting normals as the hull extrusion direction is a common reason for broken outlines around the cheeks, eyes and hair tips.

---

# 9. Hair and eye visibility through the fringe

Although this lane is primarily about proportions, hair is fundamental to whether the face looks professionally designed.

## 9.1 How high-quality game hair is organized

The VRoid documentation describes guide-based hair generation, individual control points, cross-section profiles, twist, material highlights and separately controlled hair groups. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/900005678786-How-do-I-customize-hairstyles))

Its polygon-reduction example is particularly useful:

- Original hair: **5,496 polygons**.
- Reduced smoothness and simpler cross-section: **1,304 polygons**.
- Restored fringe quality while simplifying the rear: **1,400 polygons**.

This is not a triangle budget for modern games, but it demonstrates how concentrating detail on prominent curves can outperform uniform subdivision. ([vroid.pixiv.help](https://vroid.pixiv.help/hc/en-us/articles/360013210674-How-to-decrease-the-number-of-hair-polygons))

### Proposed hair construction for the couple

| Component | Him | Her |
|---|---:|---:|
| Crown volume above skull | 22 mm | 20 mm |
| Side volume beyond bare head, per side | 22.5 mm | 25 mm |
| Main cranial silhouette width | 211 mm | 214 mm |
| Primary fringe groups | 6–9 | 7–11 |
| Primary rear/side masses | 8–12 | 12–18 |
| Secondary separating locks | 12–20 | 18–30 |
| Sparse accent strands | 6–12 | 10–18 |
| Main lock root width | 14–32 mm | 12–30 mm |
| Main lock thickness | 4–10 mm | 3–9 mm |
| Main curve sampling | 8–14 segments | 10–18 segments |

These counts are suggested design budgets, not measured commercial values.

### Him

Use a dark, slightly asymmetric swept fringe with:

- One dominant diagonal flow.
- A controlled parting rather than a random radial explosion.
- Two or three tapered strands defining the forehead.
- A clearly visible temple transition.
- Shorter side and back masses.
- Slight variation in the rear silhouette so it is attractive from the gameplay camera.

### Her

Use a smooth, layered black hairstyle with:

- A recognizable main parting.
- Softer cheek-framing locks.
- A more continuous crown arc.
- One clearly designed large rear silhouette.
- Several secondary locks that separate during movement.
- Fine accents only where they add something to the outline.

A high-quality hairstyle is not thousands of independently randomized strands. It is a controlled hierarchy of masses.

For the heroine especially, model the rear hairstyle carefully: the third-person player will spend much more time seeing the back of her hair than the front of her face.

## 9.2 Black hair is not physically black

Suggested colour palette:

| Region | Him | Her |
|---|---|---|
| Deep occlusion | `#10101A` | `#100F19` |
| Main shadow | `#191A28` | `#1C1928` |
| Base | `#292B3C` | `#2C293C` |
| Broad highlight | `#42475F` | `#49435E` |
| Narrow highlight | `#696F8B` | `#75708D` |
| Warm tree reflection | `#876F61` | `#946F66` |

Use the warm reflection at limited strength rather than replacing the base colour. The overall read should remain black.

### Hair highlights

Bandai Namco describes a particularly interesting Blue Protocol technique: a separate hair-highlight UV layout and an authored highlight mask whose visible size varies according to position, becoming elongated toward the outer areas. The presentation describes storing highlight shape, centroid-relative coordinates and identification information in texture channels. ([game.watch.impress.co.jp](https://game.watch.impress.co.jp/docs/news/1275034.html))

For the village, a simplified version is sufficient:

- A broad, painted highlight band following the main hair flow.
- A low-intensity anisotropic response controlled by the lock tangent.
- A few narrower hand-authored highlights.
- Darkened roots and overlaps.
- A restrained coloured rim where the tree or moonlight separates the hair from the background.

Avoid giving each lock an identical glossy white stripe. That makes black hair read as plastic tubing.

## 9.3 How to draw eyebrows and eyes over hair

Anime drawing conventions sometimes allow eyebrows or eyes to remain partially visible through a fringe.

Community Star Rail rendering implementations demonstrate stencil and semi-transparent fringe approaches. The Kuro-sponsored October 2026 breakdown also devotes a section to eyes remaining visible through hair. ([github.com](https://github.com/stalomeow/StarRailNPRShader/blob/main/README.md))

I recommend a restrained version for this project.

### First solve it geometrically

- Keep at least 80–90% of each iris visible in the frontal neutral pose.
- Do not cross both pupils with thick fringe locks.
- Keep the main eyelash arc readable.
- Separate foreground bangs from side and rear hair.
- Use gaps between locks as intentional negative space.

### Then add an optional masked overlay

Render order:

1. Opaque environment and skin.
2. Normal eyes and eyebrows.
3. Opaque hair, writing a stencil ID only for designated fringe geometry.
4. Optional attenuated brow/lash overlay restricted to that fringe ID.
5. Outline and finishing passes.

Suggested overlay opacity:

| Feature | Opacity through approved fringe |
|---|---:|
| Eyebrow | 0.25–0.45 |
| Upper lash | 0.15–0.30 |
| Iris | 0–0.15 |
| Eye white | 0 |

Do not render a fully opaque white eye through a large black hair mass.

And do not simply set `depthTest = false` globally for eyes. With two playable characters, this would eventually render someone's eyes on the other person's head or through scenery.

Three.js render targets have `stencilBuffer` disabled by default. Enable it on the actual render target used by the character pass, not merely on the canvas renderer. Three.js materials also require `stencilWrite` for stencil operations and comparisons. ([threejs.org](https://threejs.org/docs/pages/RenderTarget.html))

```ts
const sceneTarget = new THREE.WebGLRenderTarget(width, height, {
  depthBuffer: true,
  stencilBuffer: true,
});

const fringeId = characterIndex + 1;

fringeMaterial.stencilWrite = true;
fringeMaterial.stencilRef = fringeId;
fringeMaterial.stencilFunc = THREE.AlwaysStencilFunc;
fringeMaterial.stencilZPass = THREE.ReplaceStencilOp;

browOverlay.stencilWrite = true;
browOverlay.stencilRef = fringeId;
browOverlay.stencilFunc = THREE.EqualStencilFunc;
browOverlay.stencilWriteMask = 0;
browOverlay.depthWrite = false;
browOverlay.transparent = true;
```

This is only the stencil configuration. The overlay still needs appropriate depth handling: verify the visible blocker belongs to the same character and is actually the designated fringe, constrain the depth difference, and fade the effect as the head approaches profile.

For low-end devices, omit the overlay entirely and rely on well-designed fringe geometry.

---

# 10. Camera FOV and phone-distance readability

## 10.1 What has actually been measured

A November 4, 2023 Bilibili technical analysis reports a **45° vertical FOV** for Genshin Impact's default open-world camera, based on projection parameters. ([bilibili.com](https://www.bilibili.com/opus/859980361087582212))

An independent May 26, 2024 HoYoLAB investigation measured perspective using a chequered floor and vanishing points at 2560×1440. Its approximate normal-camera result was a 25 mm full-frame-equivalent horizontal lens. At 16:9, this corresponds to approximately 44° vertical FOV, remarkably close to the other measurement. ([hoyolab.com](https://www.hoyolab.com/article/29085240))

These are independent PC measurements, not guarantees for every mobile build or camera mode.

Infold's August 23, 2024 developer interview describes Infinity Nikki's photographic camera as using focal-length changes, focus distance, pose selection and camera-directed gaze. This supports treating portrait mode as a distinct camera experience rather than merely moving the normal gameplay camera closer. ([unrealengine.com](https://www.unrealengine.com/developer-interviews/behind-the-scenes-of-infinity-nikki-tracing-a-glamorous-turn-to-an-unreal-open-world/))

## 10.2 Recommended Three.js camera presets

Three.js `PerspectiveCamera.fov` is the **vertical** field of view, in degrees. This distinction is important on 19.5:9 and 20:9 phones. ([threejs.org](https://threejs.org/docs/pages/PerspectiveCamera.html))

| Camera mode | Vertical FOV | Approx. subject depth | Intended composition |
|---|---:|---:|---|
| Exploration | 45° | 3.8 m | Character and village |
| Running | 48° | 4.0 m | More space ahead |
| Close interaction | 32° | 2.25 m | Upper body and partner |
| Couple portrait | 25–30° | 2.0–2.6 m | Two faces and upper bodies |
| Face inspection | 22° | 1.65 m | Detailed facial expressions |
| Blender modelling reference | Orthographic | N/A | Measurement and silhouette |

For the default exploration pose, start the camera approximately 3.6–4.0 m behind the character and 1.45–1.75 m above the ground, looking toward an anchor approximately 1.0–1.2 m high. Adjust the actual boom and pitch after checking the projected character bounds.

Do not use Three.js's introductory 75° vertical FOV for the portrait camera. That example is appropriate for demonstrating perspective, not as a universal third-person character setting.

At 20:9, a 45° vertical FOV already produces approximately **85.3° horizontal FOV**.

## 10.3 How many pixels will the eyes actually occupy?

This is important enough to calculate directly.

For a frontal segment of height `h`, at camera-space depth `d`, projected onto a render target of height `H`:

```text
pixels = h × H / (2 × d × tan(verticalFOV / 2))
```

Using a **720-pixel-high internal render target**, the proposed geometry gives:

| Feature | Exploration 45°, 3.8 m | Interaction 32°, 2.25 m | Portrait 22°, 1.65 m |
|---|---:|---:|---:|
| Male full body | 412 px | 1,004 px | 2,020 px |
| Female full body | 389 px | 949 px | 1,908 px |
| Male anatomical head | 55 px | 134 px | 269 px |
| Female anatomical head | 54 px | 131 px | 264 px |
| Male eye width | **8.9 px** | **21.8 px** | **43.8 px** |
| Female eye width | **9.6 px** | **23.4 px** | **47.1 px** |
| Male eye opening height | **3.2 px** | **7.8 px** | **15.7 px** |
| Female eye opening height | **4.3 px** | **10.6 px** | **21.3 px** |
| Male mouth width | 8.7 px | 21.2 px | 42.7 px |
| Female mouth width | 7.8 px | 19.0 px | 38.2 px |

These are analytical projections assuming a level frontal camera and common feature depth, not measured device performance. The projection scales are approximately 229, 558 and 1,122 pixels per metre respectively. 

**This explains why an elaborate face can look bad during gameplay.** His entire eye opening is only about three pixels tall at normal distance.

A two-pixel outline around it can obliterate the eye.

### The solution is not unlimited polygon count

Implement a projected-size-dependent face LOD:

| Projected head height | Rendering treatment |
|---|---|
| Above 180 px | Full iris detail, secondary highlights, subtle lower lashes and lip shading |
| 100–180 px | Full eye shape with reduced fine detail |
| 55–100 px | Strong upper lashes, simplified iris, clean mouth, restrained SDF |
| 30–55 px | No tiny lower lash details, simplified highlights, no fine nose outline |
| Below 30 px | Prioritize face colour grouping and hair silhouette |

Do not dynamically enlarge the whole head whenever

## Cited URLs

