# 首發模型接入清單

目前全部待交付，檔名是接入約定，未匯入或驗證骨架。以下各列依順序一一對應，路徑相對本目錄，副檔名 .glb。若改交 FBX，先檢查單位、根骨及動畫再更新清單。

- 角色以 1.8 公尺膠囊作比例參考，地面原點在雙腳中央，朝 −Z，Y 朝上。碰撞與可視骨架分開，移動由 CharacterBody3D 驅動，原地步態依實際位移配速。
- 人物要有待機、走、跑、攻擊、施法、受擊、死亡。NPC 核對待機與互動。怪物驗待機、走、攻擊、受擊、死亡。寵物另驗跑步。首領另驗四招的動作與命中點。逐檔記錄骨架、片段名、時長、面數、朝向與比例後才啟用。
- 靜態物件使用獨立碰撞，不以渲染網格代替。超出手機負載時先回報重拓撲需求。

|目錄|名稱|檔名主體|
|---|---|---|
|characters|騎士男、女，妖精男、女|knight_male, knight_female, elf_male, elf_female|
|characters|刺客男、女，法師男、女|assassin_male, assassin_female, mage_male, mage_female|
|npc|雜貨商人、武器商人、傳送師、守衛、村長、世界 BOSS 報名員|grocer, arms_dealer, teleporter, guard, elder, registrar|
|monsters|櫻花史萊姆、櫻花花妖精、櫻樹精、櫻花蜜蜂|sakura_slime, blossom_fairy, cherry_treant, blossom_bee|
|monsters|森林蜘蛛、毒蘑菇怪、洞窟蝙蝠、水晶蜥蜴|forest_spider, toxic_mushroom, cave_bat, crystal_lizard|
|monsters|翡翠鹿靈、草原野牛、草原獅王、哥布林酋長|jade_stag, bison, lion_king, goblin_chief|
|monsters|沙漠毒蠍、沙蟲、沙漠巨人、沙漠盜墓者|scorpion, sand_worm, desert_giant, tomb_raider|
|monsters|雪原雪狼、雪女、冰原巨熊、冰晶狐|snow_wolf, snow_maiden, polar_bear, ice_fox|
|monsters|魔族小惡魔、魔族士兵、亡靈法師、死亡騎士|imp, demon_guard, necromancer, death_knight|
|pets|小霜狼、暗影貓、小獵犬、兔子、杜賓狗|frost_pup, shadow_cat, hound, rabbit, doberman|
|boss|深海海妖王|abyss_siren|
|props|小屋、攤位、噴泉、路燈、櫻花樹、一般樹、松樹|house, stall, fountain, lamp, cherry, tree, pine|
|props|石橋、圍欄、木箱、木桶、傳送石、仙人掌、冰柱、冰塊|bridge, fence, crate, barrel, portal_stone, cactus, icicle, ice|
|props|洞窟水晶、石柱、魔王城門、外牆、塔、火把、祭壇、祭壇石柱|crystal, pillar, gate, wall, tower, torch, altar, altar_pillar|
