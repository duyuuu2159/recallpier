/* English and Chinese editions are distinct study decks, not machine-translated user data. */
function coastalNotes(E, language, date) {
  const zh = language === "zh";
  const groups = zh ? ["海洋与潮汐", "光与天空", "风与天气", "岩石与海岸"] :
    ["Ocean & tides", "Light & sky", "Wind & weather", "Rocks & shores"];
  const notes = [
    [0,"为什么海水看起来是蓝色的？","水对红光的吸收比蓝光强。水中散射回来的光因此常偏蓝，天空的倒影也会影响海面颜色。",
      "Why does the sea look blue?","Water absorbs red light more strongly than blue. Light scattered back to you is often blue; reflections of the sky also play a part."],
    [1,"日落时，太阳为什么偏红？","阳光斜穿更厚的大气，较短波长的蓝光更容易散射到别处，直射光中就剩下更多红光。",
      "Why does the setting sun look red?","Sunlight travels through more atmosphere at a low angle. More blue light scatters away, leaving a redder direct beam."],
    [2,"白天的海风通常吹向哪里？","由海面吹向陆地。白天陆地往往升温更快，暖空气上升，海上较凉的空气从近地面补入。",
      "Which way does a daytime sea breeze blow?","From sea to land. Land usually warms faster by day; rising warm air over land draws cooler marine air inland at the surface."],
    [3,"海蚀拱门是怎么形成的？","海浪沿岬角的裂隙侵蚀出海洞。洞穴逐渐贯通，顶部仍连接着，就成了拱门。",
      "How can a sea arch form?","Waves enlarge weaknesses in a headland into caves. When a passage cuts through and a rocky roof remains, it forms an arch."],
    [0,"为什么海水是咸的？","岩石风化释放的离子随河流入海，海底也有离子交换。蒸发带走水，却把溶解的盐留在海里。",
      "Why is seawater salty?","Rivers carry ions from weathered rock; the seafloor also exchanges ions with water. Evaporation removes water but leaves dissolved salts."],
    [1,"海面上闪亮的光路从何而来？","许多小波面恰好把太阳光反射到眼睛里。每个小波面都是一面角度不同的镜子。",
      "What makes a path of glitter on the water?","Many small wave faces happen to reflect sunlight toward your eyes. Each behaves like a little mirror at a different angle."],
    [2,"风向中的“北风”指什么？","指从北方吹来的风。命名依据是风的来向，而不是去向。",
      "What is a northerly wind?","A wind blowing from the north. Winds are named for the direction they come from."],
    [3,"涨潮和退潮之间露出的海岸带叫什么？","潮间带。高潮时它被海水覆盖，低潮时又露出水面。",
      "What is the strip between high and low tide called?","The intertidal zone. It is covered at high tide and exposed at low tide."],
    [0,"除了月球，哪个天体显著影响潮汐？","太阳。太阳与月球的引潮作用相互叠加，使潮差随月相变化。",
      "Besides the Moon, what strongly affects tides?","The Sun. Its tidal influence combines with the Moon’s to change tidal ranges through the lunar cycle."],
    [1,"为什么地平线附近的天空颜色更浅？","视线穿过更长的大气路径，来自空气分子和微粒的多次散射让颜色趋于淡白。",
      "Why can a blue sky look pale near the horizon?","The longer path through the air involves more scattering by molecules and particles, washing blue toward white."],
    [2,"海雾是云吗？","是。雾是贴近地面的云，通常由悬浮在空气中的细小水滴组成。",
      "Is sea fog a cloud?","Yes. Fog is a cloud at the surface, usually made of tiny water droplets suspended in air."],
    [3,"海滩的沙粒为什么常有圆角？","沙粒被水反复搬运，彼此碰撞、摩擦，棱角逐渐磨去。",
      "Why are many beach grains rounded?","Repeated transport in water makes grains collide and rub together, gradually wearing down sharp edges."],
    [0,"“潮差”量的是什么？","相邻高潮与低潮之间的水位高度差，不是两次潮汐的时间间隔。",
      "What does tidal range measure?","The vertical difference between a high tide and an adjacent low tide, not the time between them."],
    [1,"在海岸看到彩虹时，太阳通常在哪一边？","通常在观察者背后。前方的水滴折射、内反射并再次折射光线，形成彩虹。",
      "Where is the Sun when you face a rainbow?","Usually behind you. Droplets ahead refract, internally reflect and refract the light again."],
    [2,"天气图上的等压线连接哪些点？","同一时刻气压相同的点。等压线越密集，水平气压梯度通常越大。",
      "What does an isobar connect?","Places with the same pressure at a given time. Closer spacing usually indicates a larger horizontal pressure gradient."],
    [3,"什么是岬角？","伸入海域的突出陆地。较坚硬的岩石有时比两侧更耐侵蚀，因而留下岬角。",
      "What is a headland?","A projection of land into the sea. More resistant rock can remain where softer rock on either side has eroded."],
    [0,"新月和满月附近常见哪种潮？","大潮。太阳、地球与月球近乎成一直线，太阳与月球的引潮作用相互加强。",
      "Which tides occur near new and full Moon?","Spring tides. The Sun, Earth and Moon nearly align, reinforcing the solar and lunar tidal effects."],
    [1,"阴天为什么看不清物体的影子？","云层让天空成为大面积的漫射光源。来自不同方向的光填亮了原本的阴影。",
      "Why do shadows look softer on cloudy days?","Clouds spread the light over a large area of sky. Light from different directions fills in the shade."],
    [2,"陆风一般在什么时候出现？","常在夜间。陆地通常比海面降温快，近地面的空气就可能由陆地流向海洋。",
      "When does a land breeze typically form?","At night. Land often cools faster than the sea, so near-surface air can move offshore."],
    [3,"海蚀拱门坍塌后可能留下什么？","海蚀柱。原来支撑拱门外侧的岩体孤立在近岸海中。",
      "What can remain after a sea arch collapses?","A sea stack: the outer support of the former arch stands isolated off the coast."],
    [0,"涌浪与本地风浪有什么不同？","涌浪传出了产生它的风区，波列通常更规整；本地风浪仍受附近的风直接作用。",
      "How is swell different from local wind waves?","Swell has traveled outside its generating wind field and often arrives in more orderly sets. Local waves still feel the wind forming them."],
    [1,"看远去的船，为什么船身常比桅杆先消失？","地球表面弯曲，远处较低的部分先落到几何地平线以下。大气折射也可能改变可见距离。",
      "Why can a departing hull disappear before its mast?","Earth curves away, hiding lower parts below the geometric horizon first. Atmospheric refraction can also affect visibility."],
    [2,"相对湿度达到 100% 表示什么？","在当前温度下，空气中的水汽达到饱和。继续降温就可能出现凝结。",
      "What does 100% relative humidity mean?","Water vapor is at saturation at that temperature. Further cooling may lead to condensation."],
    [3,"漂沙为什么能沿着海岸移动？","波浪斜着冲上海滩，回流水常顺着坡面退下。反复的锯齿形运动使沙粒沿岸迁移。",
      "How does sand move along a beach?","Waves run up the shore at an angle, and backwash often returns down the slope. Repeated zigzags carry grains along the coast."],
    [0,"波长是指什么距离？","相邻两个波峰之间，或相邻两个波谷之间的水平距离。",
      "What is a wavelength?","The horizontal distance from one crest to the next, or from one trough to the next."],
    [1,"为什么隔着水看浅滩，水底显得更浅？","光从水进入空气时折射。眼睛按直线反推光路，会把水底看得比实际位置更高。",
      "Why can a sandy bottom look shallower than it is?","Light bends when it leaves water for air. Tracing those rays back in straight lines puts the apparent bottom higher."],
    [2,"测风速的仪器叫什么？","风速计。常见的杯式风速计利用风杯的转速来推算风速。",
      "What instrument measures wind speed?","An anemometer. A cup anemometer infers speed from how fast its cups turn."],
    [3,"退潮时岩石凹处留下的小水池叫什么？","潮池。海水退去后滞留在岩石洼地里，直到下一次海浪或涨潮补水。",
      "What is a tide pool?","A pocket of seawater left in a rocky hollow as the tide recedes, replenished by waves or the returning tide."],
    [0,"浪花为什么是白色的？","浪花中有许多小气泡。光在水和空气的界面上多次散射，混合后看起来近似白色。",
      "Why does surf look white?","Many air bubbles scatter light repeatedly at water–air boundaries. The mixed light looks nearly white."],
    [1,"远山为什么常常泛蓝？","山与眼睛之间的空气把散射的天空光加入视线，远处景物的反差降低，色彩也偏向天空。",
      "Why do distant hills often look blue?","Air between you and the hills adds scattered skylight to the view, reducing contrast and shifting colors toward the sky."],
    [2,"海风和季风有什么尺度上的不同？","海陆风通常是沿岸的日夜变化；季风是更大区域中随季节发生的盛行风向变化。",
      "How do sea breezes differ from monsoons in scale?","Sea and land breezes often follow a daily coastal cycle. Monsoons involve seasonal shifts in prevailing winds across larger regions."],
    [3,"河口湾中的水为什么常带咸味？","河流的淡水和海洋的咸水在这里混合，盐度会随潮汐和河流流量改变。",
      "Why can estuary water taste salty?","Fresh river water mixes with seawater. The salinity changes with tides and river flow."]
  ];
  const rows = notes.map(([g, qz, az, qe, ae]) =>
    ({question:zh ? qz : qe, answer:zh ? az : ae, group:groups[g]}));
  const deck = E.append(E.create(zh ? "海岸观察手册" : "Coastal Field Notes"), rows, date);
  let next = 0;
  for (const [i,count] of [10,4,3,2,5,2,3,3].entries()) {
    for (let j = 0; j < count; j++) deck.cards[next++].step.due = E.plus(date, i);
  }
  return deck;
}
if (typeof module !== "undefined" && module.exports) module.exports = coastalNotes;
