/**
 * When the conditions of weapons, artifact sets and resonances are met, by the
 * key that owns them. The language is explained in `rules.ts`.
 */
export const gearRules: Record<string, string> = {
  Absolution: 'bondStacks bond 6s x3',
  AthameArtis: 'burstHit hit:Q 3s >both',
  Azurelight: `afterSkill E 12s
    noEnergy owncost:=0 | ask:energy`,
  BeyondTheChrysalis: `devotion E,Q 10s /10
    defiance ask:order`,
  BlackcliffLongsword: 'PressTheAdvantage ask:defeat',
  CalamityOfEshu: 'passive shielded',
  CinnabarSpindle: 'SpotlessHeart on',
  CoolSteel: 'BaneOfWaterAndIce aura:hydro+cryo+frozen',
  DarkIronSword: 'Overloaded react:electro 12s',
  Emberwell: `react react 12s
    stellar react:stellar 12s`,
  ExaiphanesBlade: 'passive hit 8s /5',
  FinaleOfTheDeep: `afterSkill E 15s /10
    bond healed 15s & E 15s`,
  FleuveCendreFerryman: 'afterSkill E 5s',
  FluteOfEzpitzal: 'afterSkill E 15s',
  FreedomSworn: 'MillennialMovement react 12s n2 /20',
  HaranGeppakuFutsu: 'HonedFlow E 8s x2',
  HarbingerOfDawn: 'SkyPiercingMight hp:>=90 | ask:hp',
  HereticsMoltenBlade: 'passive ask:moving',
  IronSting: 'InfusionStinger hit:any.ele 6s x2 /1',
  KagotsurubeIsshin: 'passive hit:N+C+P 8s /8',
  KeyOfKhajNisut: 'afterSkill hit:E 20s x3 /0.3',
  LightbearingMoonshard: 'passive E 5s',
  LightOfFoliarIncision: 'afterNormalEle hit:N.ele 12s /12',
  LionsRoar: 'BaneOfFireAndThunder aura:pyro+electro',
  MistsplitterReforged: 'MistsplittersEmblem hit:N.ele 5s + Q 10s + on',
  MoonweaversDawn: 'energy 40=owncost<=40 | 60=owncost<=60',
  NewBough: 'passive hit 6s x3 /1',
  PeakPatrolSong: `odeStacks hit:N+P 6s x2 /0.1
    odeMaxed hit:N+P 15s n2`,
  PrototypeRancour: 'stack hit:N+C 6s x4 /0.3',
  RoyalLongsword: 'stack ask:crit',
  SapwoodBlade: 'passive react:dendro 12s /20',
  SerenitysCall: 'afterReaction react 12s',
  SilverLight: 'passive E 12s x2',
  SkyriderSword: 'Determination Q 15s',
  SkywardBlade: 'SkyPiercingMight Q 12s',
  SplendorOfTranquilWaters: `selfHpChange hp 6s x3 /0.2
    teamHpChange others.hp 6s x2 /0.2`,
  SturdyBone: 'afterSprint D 7s',
  SummitShaper: `GoldenMajesty hit 8s x5 /0.3
    WithShield shielded`,
  TheAlleyFlash: 'ItinerantHero ask:damage',
  TheDockhandsAssistant:
    'symbolsConsumed 3=E,Q 10s /15 & heal,healed 30s | ask:heal',
  ToukabouShigure: 'passive hit 10s /15',
  UrakuMisugiri: 'teamGeo team.hit:any.geo 15s',
  WhitelakeFrostfeather: 'passive hit:E 8s x3 /0.1',
  WolfFang: `skillStacks hit:E 10s x4 /0.1
    burstStacks hit:Q 10s x4 /0.1`,
  Akuoumaru: 'WatatsumiWavewalker allcosts',
  ATeaspoonOfTranscendence: 'passive hit:C 5s x3 /0.2',
  AThousandBlazingSuns: `passive E,Q 6s /10
    nightsoul points 3s`,
  BeaconOfTheReedSea: `afterSkill hit:E 8s
    afterDmg ask:damage
    noShield unshielded`,
  BlackcliffSlasher: 'PressTheAdvantage ask:defeat',
  BladeOfAtonement: `react react 12s
    stellar react:stellar 12s`,
  BlazingLionfang: 'spark offfield 10s from5',
  BloodtaintedGreatsword: 'BaneOfFireAndThunder aura:pyro+electro',
  EarthShaker: 'pyroReaction team.react:pyro 8s',
  FangOfTheMountainKing:
    'stacks hit:E,team.react:burning,team.react:burgeon 6s x6 /0.5',
  FerrousShadow: 'Unbending ask:hp',
  FlameForgedInsight:
    'passive react:electrocharged,react:lunarcharged,react:bloom,react:lunarbloom,react:crystallize,react:lunarcrystallize 15s /15',
  ForestRegalia: 'passive react:dendro 12s /20',
  ForgedByTheGoldenMelody: `movement ask:order
    contra ask:order`,
  FruitfulHook: 'afterPlunging hit:P 10s',
  GestOfTheMightyWolf: 'stacks hit:N,E,E,C,C 4s x4',
  MailedFlower: 'passive hit:E,react 8s',
  MasterKey: 'afterReaction react 12s',
  PortablePowerSaw:
    'symbolsConsumed 3=E,Q 10s /15 & heal,healed 30s | ask:heal',
  Rainslasher: 'BaneOfStormAndTide aura:hydro+electro',
  RoyalGreatsword: 'stack ask:crit',
  SerpentSpine: 'Wavesplitter onfield every4s x5',
  SkyriderGreatsword: 'stack hit:N+C 6s x4 /0.5',
  SongOfBrokenPines: 'RebelsBannerHymn hit:N+C 12s n4 /20',
  TalkingStick: `affectedPyro ask:damage
    affectedOther ask:damage`,
  TheBell: `RebelliousGuardian ask:damage
    WithShield shielded`,
  TheUnforged: `GoldenMajesty hit 8s x5 /0.3
    WithShield shielded`,
  TidalShadow: 'afterHeal healed 8s',
  TorrentsOfSpring:
    'measure enhanced=react:stellarconduct 15s >both | on=hit:any.electro 15s >both',
  UltimateOverlordsMegaMagicSword: 'melusines quest',
  Verdict: 'seals team.react:crystallize,team.react:lunarcrystallize 15s x2 /1',
  Whiteblind: 'stack hit:N+C 6s x4 /0.5',
  WhiteIronGreatsword: 'CullTheWeak ask:defeat',
  WolfsGravestone: 'WolfishTracker ask:enemyHp',
  BlackcliffPole: 'PressTheAdvantage ask:defeat',
  BlackTassel: 'PressTheAdvantage ask:enemy',
  BloodsoakedRuins: `afterBurst Q 3.5s
    afterLc react:lunarcharged 6s`,
  CalamityQueller: 'stack E 20s every1s x6',
  CrimsonMoonsSemblance: 'bond 2=bond:>=30 | 1=bond:>=1',
  Deathmatch: 'stack ask:enemies',
  DisasterAndRemorse: `unforgivable E 3s,hit:E+Q 3s & E 17s
    irreparable E 3s,hit:N+C 3s & E 17s`,
  DragonsBane: 'BaneOfFlameAndWater aura:hydro+pyro',
  EngulfingLightning: 'TimelessDream Q 12s',
  FootprintOfTheRainbow: 'afterSkill E 15s',
  FracturedHalo: `afterSkillBurst E,Q 20s
    afterShield shieldmade 20s & E,Q 20s >active`,
  Frostbreath: 'react react:cryo,react:hydro 15s /16',
  LumidouceElegy: 'stacks react:burning,hit:any.dendro 8s x2 & aura:burning 8s',
  MissiveWindspear: 'passive react 10s',
  Moonpiercer: 'passive react:dendro 12s /20',
  MountainBracingBolt: 'afterOtherSkill others.E 8s',
  PrimordialJadeWingedSpear: 'stack hit 6s x7 /0.3',
  ProspectorsDrill: 'marksConsumed 3=E,Q 10s /15 & heal,healed 30s | ask:heal',
  PrototypeStarglitter: 'stack E 12s x2',
  RoyalSpear: 'stack ask:crit',
  SacrificersStaff: 'passive hit:E 6s x3',
  SongOfTheVigil: 'stellar react:stellar 12s',
  StaffOfHoma: 'RecklessCinnabar hp:<=49 | ask:hp',
  StaffOfTheScarletSands: 'stacks hit:E 10s x3 /0.3',
  SymphonistOfScents: 'healing heal 3s',
  TamayurateiNoOhanashi: 'afterSkill E 10s',
  VortexVanquisher: `GoldenMajesty hit 8s x5 /0.3
    WithShield shielded`,
  WavebreakersFin: 'WatatsumiWavewalker allcosts',
  AlleyHunter: 'OppidanAmbush offfield every1s x10 decay',
  AmosBow: 'StrongWilled ask:distance',
  AquaSimulacra: 'passive on',
  AstralVulturesCrimsonPlumage: 'passive react:swirl 12s',
  BlackcliffWarbow: 'PressTheAdvantage ask:defeat',
  BreezeborneRefrain: 'viper hit:E+Q 12s n3 /12',
  ChainBreaker: 'natlanOrNonEle ask:team',
  Cloudforged: 'energyStacks Q 18s x2',
  CompoundBow: 'InfusionArrow hit:N+C 6s x4 /0.3',
  CovenantOfFrostAndSnow: 'passive E 12s',
  ElegyForTheEnd: 'ThePartingRefrain hit:E+Q 12s n4 /20',
  FadingTwilight: 'state ask:order',
  FlowerWreathedFeathers: 'passive C 10s every0.5s x6',
  GoldenFrostboundOath: `skillOrLc hit:E,hit:lunarcrystallize 6s
    moondrift hit:E,hit:lunarcrystallize 6s & team.react:lunarcrystallize 10s >others`,
  Hamayumi: 'FullDraw ask:energy',
  HuntersPath: 'passive hit:C 10s /12',
  IbisPiercer: 'passiveStacks hit:C 6s x2 /0.5',
  KingsSquire: 'passive E,Q 12s /20',
  MitternachtsWaltz: `EvernightDuetNormal hit:E 5s
    EvernightDuetSkill hit:N 5s`,
  MouunsMoon: 'WatatsumiWavewalker allcosts',
  PolarStar: 'GoldenMajesty hit:N 12s + hit:C 12s + hit:E 12s + hit:Q 12s',
  Predator: 'PressTheAdvantage hit:any.cryo 6s x2',
  PrototypeCrescent: 'Unreturning ask:weakspot',
  RainbowSerpentsRainBow: 'passive offfield & hit 8s',
  RangeGauge: 'marksConsumed 3=E,Q 10s /15 & heal,healed 30s | ask:heal',
  RavenBow: 'BaneOfFlameAndWater aura:hydro+pyro',
  RoyalBow: 'Focus ask:crit',
  ScionOfTheBlazingSun: 'afterHit hit:C 12s /10',
  Silverdawn: 'passive E,Q 6s,react:stellar 3s,hit:stellar 3s',
  SilvershowerHeartstrings: 'blessingStacks E 25s + bond 25s + heal 20s',
  Slingshot: 'Slingshot ask:distance',
  SnareHook: 'afterReaction react 12s',
  SongOfStillness: 'afterHeal healed 8s',
  TheDaybreakChronicles: 'passive hit:N+E+Q 6s x6 /0.1',
  ThunderingPulse: 'RuleByThunder hit:N 5s + E 10s + on',
  WindblumeOde: 'WindblumeWish E 6s',
  AngelosHeptades: 'shield shieldmade 20s >active',
  BalladOfTheBoundlessBlue: 'hits hit:N+C 6s x3 /0.3',
  BlackcliffAgate: 'PressTheAdvantage ask:defeat',
  CashflowSupervision: 'hpChanges hp 4s x3 /0.3',
  ClashOfKings: 'skill E 6s /12,hit:C 6s & E 12s',
  CranesEchoingCall: 'passive hit:P 20s >all',
  DawningFrost: `chargedHit hit:C 10s
    skillHit hit:E 10s`,
  DodocoTales: `DodoventureNormal hit:N 6s
    DodoventureCharged hit:C 6s`,
  EchoesOfTheHeart: `react react 12s
    stellar react:stellar 12s`,
  EmeraldOrb: 'Rapids react:hydro 12s',
  EtherlightSpindlelute: 'condPassive E 20s',
  FlowingPurity: `afterSkill E 15s /10
    bond healed 15s & E 15s`,
  FruitOfFulfillment: 'stacks react 6s x5 /0.3',
  HakushinRing:
    'SakuraSaiguu anemo=react:swirl-electro 6s | geo=react:crystallize-electro 6s | hydro=react:electrocharged,react:lunarcharged,react:hyperbloom 6s | pyro=react:overloaded 6s | cryo=react:superconduct,react:stellarconduct 6s | dendro=react:quicken,react:aggravate,react:spread,react:hyperbloom 6s',
  HymnOfTheMaelstrom: `stacks heal 10s x3
    frozenSwirl team.react:frozen,team.react:stellarswirl 5s`,
  JadefallsSplendor: 'condPassive Q,shieldmade 3s',
  KagurasVerity: 'KaguraDance E 24s x3',
  LostPrayerToTheSacredWinds: 'BoundlessBlessing onfield every4s x4',
  MagicGuide: 'BaneOfStormAndTide aura:hydro+electro',
  MappaMare: 'InfusionScroll react 10s x2',
  MemoryOfDust: `GoldenMajesty hit 8s x5 /0.3
    WithShield shielded`,
  NightweaversLookingGlass: `afterHydroOrDendro hit:E.hydro,hit:E.dendro 4.5s >all
    afterLunarBloom team.react:lunarbloom 10s >all`,
  NocturnesCurtainCall: 'passive react:lunar,hit:lunar 12s',
  OathswornEye: 'faLight E 10s',
  PrototypeAmber: 'Gliding Q 6s',
  QuantumCatalyst: 'stacks react:electro 12s x5',
  ReliquaryOfTruth: `afterSkill E 12s
    afterLunarBloom hit:lunarbloom 4s`,
  RingOfYaxche: 'afterSkill E 10s',
  RoyalGrimoire: 'stack ask:crit',
  SacrificialJade: 'offField offfield 10s from5',
  SolarPearl: `solarShineNormal hit:N 6s
    solarShineSkillBurst hit:E+Q 6s`,
  StarcallersWatch: 'shield shieldmade 15s >active',
  StarsealedEdict: `skill E 20s
    stacks team.react 20s x3 & E 20s`,
  SunnyMorningSleepIn: `swirl react:swirl,react:stellarswirl 6s
    afterSkill hit:E 9s
    afterBurst hit:Q 30s`,
  SurfsUp: 'stacks E 14s x4 every0.1s',
  TheWidsith: 'Debut ask:random',
  ThrillingTalesOfDragonSlayers: 'Heritage out 10s /20 >next',
  TomeOfTheEternalFlow: 'hpChanges hp 4s x3 /0.3',
  TulaytullahsRemembrance: `timePassive E 14s every1s x12
    hitPassive hit:N 14s x5 /0.3 & E 14s`,
  TwinNephrite: 'GuerillaTactics ask:defeat',
  VividNotions: `dawn P 15s
    twilight E,Q 15s`,
  WaveridingWhirl: 'passive E 10s /15',
  WineAndSong: 'EverChanging D 5s',

  ADayCarvedFromRisingWinds: 'set4 hit:N+C+E+Q 6s',
  ArchaicPetra:
    'element hydro=react:crystallize-hydro,react:lunarcrystallize 10s >all | pyro=react:crystallize-pyro 10s >all | cryo=react:crystallize-cryo 10s >all | electro=react:crystallize-electro 10s >all',
  AubadeOfMorningstarAndMoon: 'set4 offfield 3s',
  Berserker: 'hp hp:<=69 | ask:hp',
  BlizzardStrayer: 'state frozen=aura:frozen | cryo=aura:cryo+frozen',
  BloodstainedChivalry: 'defeat ask:defeat',
  BraveHeart: 'hp ask:enemyHp',
  CelestialGift: 'set4 E 20s >all',
  CrimsonWitchOfFlames: 'stack E 10s x3',
  DeepwoodMemories: 'set4 hit:E+Q 8s',
  DesertPavilionChronicle: 'set4 hit:C 15s',
  DisenchantmentInDeepShadow:
    'state team.react:superconduct,team.react:stellarconduct 12s',
  EchoesOfAnOffering: 'mode ask:random',
  EpochalAdvent: 'starspark E,Q,N 6s',
  FinaleOfTheDeepGalleries: `0EnergyNoBurst owncost:=0 | ask:energy
    0EnergyNoNormal owncost:=0 | ask:energy`,
  FlowerOfParadiseLost:
    'stacks react:bloom,react:hyperbloom,react:burgeon,react:lunarbloom 10s x4 /1',
  FragmentOfHarmonicWhimsy: 'stacks bond 6s x3',
  GildedDreams: `passive react 8s /8
    overrideSame ask:choice
    overrideOther ask:choice`,
  GoldenTroupe: 'set4 offfield 2s',
  HeartOfDepth: 'skill E 15s',
  HeartOfTheFurnace: '4Stellar react:stellar,hit:stellar 12s >all',
  HuskOfOpulentDreams: 'stack hit:any.geo 6s x4 /0.3 + offfield every3s x4',
  Instructor: 'set4 react 8s',
  Lavawalker: 'state aura:pyro+burning',
  LongNightsOath: 'stacks hit:P,hit:C,hit:C,hit:E,hit:E 6s x5',
  MaidenBeloved: 'state E,Q 10s',
  MarechausseeHunter: 'set4 hp 5s x3',
  MartialArtist: 'state E 8s',
  NightOfTheSkysUnveiling: '4GleamingMoon team.react:lunar 4s & onfield 4s',
  NighttimeWhispersInTheEchoingWoods: `afterSkill E 10s
    crystallize team.react:crystallize,team.react:lunarcrystallize 15s`,
  NoblesseOblige: 'set4 Q 12s >all',
  NymphsDream: 'set4 hit:N 8s + hit:C 8s + hit:P 8s + hit:E 8s + hit:Q 8s',
  ObsidianCodex: `2NightsoulBlessing points 3s & onfield
    4NightsoulConsume points 6s & onfield`,
  PaleFlame: 'stacks hit:E 7s x2 /0.3',
  RetracingBolide: 'state shielded',
  ScarletProof: '4Ss react:stellarswirl 10s',
  ScrollOfTheHeroOfCinderCity: `react_anemo react:swirl 15s >all
    react_geo react:crystallize,react:lunarcrystallize 15s >all
    react_electro react:electro 15s >all
    react_hydro react:hydro 15s >all
    react_pyro react:pyro 15s >all
    react_cryo react:cryo 15s >all
    react_dendro react:dendro 15s >all
    nightsoul_anemo react:swirl 20s & points 20s >all
    nightsoul_geo react:crystallize,react:lunarcrystallize 20s & points 20s >all
    nightsoul_electro react:electro 20s & points 20s >all
    nightsoul_hydro react:hydro 20s & points 20s >all
    nightsoul_pyro react:pyro 20s & points 20s >all
    nightsoul_cryo react:cryo 20s & points 20s >all
    nightsoul_dendro react:dendro 20s & points 20s >all`,
  ShimenawasReminiscence: 'usedEnergy E 10s',
  SilkenMoonsSerenade: '4GleamingMoon hit:any.ele 8s >all',
  SongOfDaysPast: 'healing ask:amount',
  TenacityOfTheMillelith: 'skill hit:E 3s >all',
  Thundersoother: 'state aura:electro',
  TinyMiracle: 'element ask:damage',
  UnfinishedReverie: 'stacks aura:burning 6s every0.2s x5',
  VermillionHereafter: `afterBurst Q 16s & onfield
    stacks drain 16s x4 /0.8 & Q 16s & onfield`,
  ViridescentVenerer: `swirlhydro react:swirl-hydro 10s >all
    swirlpyro react:swirl-pyro 10s >all
    swirlcryo react:swirl-cryo,react:stellarswirl 10s >all
    swirlelectro react:swirl-electro 10s >all`,
  VourukashasGlow: 'set4 ask:damage',

  resonance: `ShatteringIce on=aura:cryo+frozen @75 | half=aura:cryo+frozen @25
    EnduringRock flag:geo-res:=1 >active
    EnduringRockHit flag:geo-res:=1 15s >all
    SprawlingCanopy2ele team.react:burning,team.react:quicken,team.react:bloom,team.react:lunarbloom 6s >all
    SprawlingCanopy3ele team.react:aggravate,team.react:spread,team.react:hyperbloom,team.react:burgeon 6s >all`,
  reaction: `superconduct team.react:superconduct 12s >all
    oppInsidePole polestar >all
    polestarStacks polestar & flag:polestar-field-stacks`,
}
