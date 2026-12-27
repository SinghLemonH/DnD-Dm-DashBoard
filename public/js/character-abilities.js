/* ============================================================
   Character Action Sheet & Homebrew Ability Config (Easy to Edit!)
   แก้เพิ่ม/ลด Action, Bonus Action, Reaction, ไอเท็มพิเศษ (เช่น Eye/Hand of Vecna)
   และ Homebrew ของแต่ละตัวละครได้ในไฟล์นี้ไฟล์เดียวเลย
   ============================================================ */
(function () {
  // ไอเท็มระดับตำนาน (Artifact / Special Items) ที่ถ้าพบในกระเป๋า D&D Beyond หรือใส่ใน specialItems ของตัวละคร จะขึ้นการ์ดอธิบายให้ทันที
  const SPECIAL_ITEM_DB = {
    'eye of vecna': {
      name: 'Eye of Vecna',
      cost: 'Action / Passive',
      tag: 'Artifact · Attunement',
      desc: 'มองเห็น Truesight และ X-ray Vision (ใช้ Action) · มี 8 ชาร์จ ร่าย Clairvoyance (1), Crown of Madness (1), Disintegrate (4), Dominate Monster (5), Eyebite (4) (DC 18) · เตือน: ทุกครั้งที่ร่ายเวทจากตา มีโอกาส 5% ที่ Vecna จะกลืนวิญญาณ!'
    },
    'hand of vecna': {
      name: 'Hand of Vecna',
      cost: 'Action / Hit',
      tag: 'Artifact · Attunement',
      desc: 'STR กลายเป็น 20 · โจมตีประชิดแถมดาเมจ 2d8 Cold · มี 8 ชาร์จ ร่าย Finger of Death (5), Sleep (1), Slow (2), Teleport (3) (DC 18) · เตือน: ทุกครั้งที่ร่ายเวท อาจถูกดึงไปทำความชั่ว'
    },
    'holy water': {
      name: 'Holy Water (น้ำมนต์)',
      cost: 'Action (ปา 20 ฟุต)',
      tag: 'Consumable',
      desc: 'Improvised Weapon ระยะ 20 ฟุต · โดน Undead / Fiend ทำดาเมจ 2d6 Radiant + หยุด Regeneration ของแวมไพร์ได้ 1 เทิร์น'
    }
  };

  // กติกาความสามารถประจำตัวละคร Lv.5 (จับคู่ด้วยคำค้นชื่อตัวละครแบบไม่สนตัวพิมพ์เล็ก-ใหญ่)
  const CHARACTER_SHEETS = [
    {
      match: 'calder',
      displayName: 'Calder',
      subtitle: 'Human · Wizard (Divination) 4 / Artificer 1',
      note: 'Spell Attack +7 · Save DC 15 · มีช่อง Spell Slot Lv.3 แต่ยังไม่มีเวท Lv.3 ของ Wizard (ยังไม่มี Fireball)',
      actions: [
        { name: 'ร่ายเวท Wizard / Artificer', tag: 'Spell DC 15 · +7 Hit', desc: 'ร่าย Cantrip (เช่น Fire Bolt) หรือเวท Lv.1-2 (Upcast ด้วยช่อง Lv.3 ได้)' },
        { name: 'แก้เฟืองล็อก / เก็บ-ย้ายป้อมปืนจิ๋ว', tag: 'Tinker\'s Arm', desc: 'ถ้าทอยแขนกลได้ 2 ต้องใช้ Action เช็ก Tinker\'s Tools DC 12 · หรือใช้ Action ยกย้าย/เก็บป้อมปืนจิ๋ว' },
        { name: 'สั่งน้อง Owlbear (Shared Command)', tag: '1 Action + 1 Bonus', desc: 'รวมทั้งตี้ 1 ครั้ง/รอบ: พุ่งชน (+6, 2d8+3), ขู่คำราม, +3 AC, หรือลากเพื่อนถอย 20 ฟุต' }
      ],
      bonusActions: [
        { name: 'เปิดกลไกแขนกล (Tinker\'s Arm)', tag: '3 ครั้ง / Long Rest', desc: 'ใช้ Bonus Action แล้วทอย 1d6 วัดดวง (Portent/Lucky ใช้ไม่ได้) · เทิร์นนี้ใช้ Bonus Action อื่นไม่ได้', rollBtn: { sides: 6, count: 1, modifier: 0, label: 'Tinker\'s Arm (1d6)' } },
        { name: 'สั่งป้อมปืนจิ๋ว (เมื่อทอยได้ 6)', tag: '1 คำสั่ง / เทิร์น', desc: 'ยิง: ระยะ 60 ฟุต (+7 to hit, 1d8 Force) หรือ ปกป้อง: ให้ Temp HP 1d8 ในระยะ 10 ฟุต' },
        { name: 'นิ้วเครื่องมือ (Tool Fingers)', tag: 'ใช้ได้ตลอด', desc: 'เปลี่ยนนิ้วเป็น Tinker\'s / Thieves\' / Smith\'s Tools หรือตะเกียงส่องสว่าง 20/20 ฟุต (ใช้เป็น Focus เวท Artificer ได้)' },
        { name: 'เวท Bonus Action (เช่น Misty Step)', tag: 'Spell Slot', desc: 'วาร์ปหนีหรือจัดตำแหน่ง (ห้ามใช้ในเทิร์นเดียวกับที่เปิดกลไกแขนกล)' }
      ],
      reactions: [
        { name: 'Shield / Absorb Elements', tag: 'Lv.1 Slot', desc: 'Shield: +5 AC จนถึงต้นเทิร์นหน้า · Absorb Elements: ลดดาเมจธาตุครึ่งหนึ่ง + เพิ่ม 1d6 ดาเมจตีครั้งถัดไป' },
        { name: 'Opportunity Attack', tag: 'Melee', desc: 'ตีศัตรูที่เดินออกนอกระยะประชิดโดยไม่ Disengage' }
      ],
      specials: [
        { name: 'Portent (Divination Wizard)', tag: '2 ลูก / Long Rest', desc: 'ทอย d20 เก็บไว้ 2 ลูกหลัง Long Rest ใช้แทนผลทอย d20 ของใครก็ได้ที่มองเห็น (ต้องประกาศก่อนทอย · ใช้กับ 1d6 แขนกลไม่ได้)' },
        { name: 'ข้อเสียแขนกลประดิษฐ์', tag: 'Passive Flaw', desc: 'หนัก 15 ปอนด์ (Disadv ว่ายน้ำ/ปีน) · โดน Lightning แขนช็อตค้างถึงจบเทิร์นหน้า · เสียงเฟืองดัง 10 ฟุต · ต้องซ่อม 1 ชม.ตอน Long Rest (ไม่ทำเหลือใช้ได้ 2 ครั้ง)' }
      ],
      tinkerArm: {
        rules: [
          'ใช้ Bonus Action เปิดกลไกแล้วทอย 1d6 (ใช้ได้ 3 ครั้ง/Long Rest นับรวมผลร้าย)',
          'Portent และ Lucky ใช้กับ 1d6 นี้ไม่ได้ · Save DC 15 · Spell Attack +7',
          'ทอยได้เลขซ้ำ 2 ครั้งติดกัน: DM ให้เศษความทรงจำเกี่ยวกับอาณาจักรเก่า 1 ภาพ',
          'ผลร้ายข้อ 1-2 ซ่อมด้วย Mending (1 นาที) นอกไฟต์ได้ · มีช่องลับในแขนซ่อนของเล็ก 1 ชิ้น (Investigation DC 15)'
        ],
        table: [
          { d6: 1, title: 'เครื่องโอเวอร์โหลด', bad: true, desc: 'ระเบิดรอบตัว 5 ฟุต (DEX DC 12, 1d6 Fire / ผ่านครึ่ง) และใช้แขนไม่ได้จนจบเทิร์นถัดไป' },
          { d6: 2, title: 'เฟืองล็อก', bad: true, desc: 'แขนแข็งค้างและกำของแน่น ต้องใช้ Action เช็ก Tinker\'s Tools DC 12 เพื่อแก้' },
          { d6: 3, title: 'เครื่องรวน', bad: true, desc: 'พ่นควัน+เสียงดัง 60 ฟุต · ทอย d20 ครั้งถัดไปของ Calder ได้ Disadvantage' },
          { d6: 4, title: 'อัดพลังเวทชั่วคราว', bad: false, desc: 'แตะอาวุธหรือเกราะตัวเอง/เพื่อนใน 5 ฟุต ได้ +1 โจมตีและดาเมจ หรือ +1 AC นาน 1 นาที' },
          { d6: 5, title: 'ประดิษฐ์ฉับพลัน', bad: false, desc: 'สร้าง 1 อย่าง (อยู่ 1 ชม.): ปืนยิงตะขอ 60 ฟุต / ระเบิดควันปา 30 ฟุต รัศมี 10 ฟุต / โล่พับ +2 AC' },
          { d6: 6, title: 'ป้อมปืนจิ๋ว', bad: false, desc: 'Tiny · AC 15 / HP 10 · วางใน 10 ฟุต อยู่ 1 นาที (ไม่ใช้ Conc.) · สั่งด้วย Bonus Action: ยิง (+7, 1d8 Force 60 ฟุต) หรือ ปกป้อง (+1d8 Temp HP ใน 10 ฟุต)' }
        ]
      }
    },
    {
      match: 'ruby',
      displayName: 'Ruby',
      subtitle: 'Half-Elf · Cleric (Life Domain) Lv.5',
      note: 'พันธะ Ruby–Chara: ห้ามแยกห่างจาก Chara เกิน 120 ฟุต (24 ช่อง)!',
      actions: [
        { name: 'ร่ายเวท Cleric (Lv.1-3)', tag: 'Disciple of Life', desc: 'เวทฮีลทุกบทบวก HP เพิ่มอีก 2 + เลเวลช่องเวท! (เช่น Cure Wounds, Mass Healing Word, Spirit Guardians, Revivify)' },
        { name: 'ถ่ายทอดมานาผ่านพันธะ (Mana Transfer)', tag: 'Action · ให้ Chara', desc: 'จ่าย 1 Action เพื่อมอบ Spell Slot (มานา) ของตัวเองเลเวลไหนก็ได้ไปให้ Chara (ต้องอยู่ในระยะพันธะ 120 ฟุต)' },
        { name: 'Channel Divinity: Preserve Life', tag: '1 ครั้ง / Short Rest', desc: 'แจกฮีลรวม 25 HP (5 × Cleric Lv) ให้เพื่อนใน 30 ฟุต (ฮีลได้ไม่เกินครึ่ง Max HP)' },
        { name: 'Channel Divinity: Turn / Destroy Undead', tag: 'CR ≤ 1/2 ตายทันที', desc: 'ไล่ผี/Undead ใน 30 ฟุต (WIS Save) ตัวที่ CR ≤ 1/2 สลายทันที' },
        { name: 'โจมตีอาวุธ / Cantrip (Sacred Flame / Toll the Dead)', tag: 'Action', desc: 'โจมตีหรือใช้ Help / Dodge / สั่งน้อง Owlbear' }
      ],
      bonusActions: [
        { name: 'Healing Word / Mass Healing Word', tag: 'Spell Slot', desc: 'ฮีลเพื่อนที่ล้มระยะไกล 60 ฟุต (+ โบนัส Disciple of Life)' },
        { name: 'Spiritual Weapon', tag: 'Lv.2 Slot (ไม่ใช้ Conc.)', desc: 'เสกอาวุธลอยโจมตีด้วย Bonus Action ทุกเทิร์น (1d8 + WIS Force)' }
      ],
      reactions: [
        { name: 'Opportunity Attack', tag: 'Melee', desc: 'โจมตีศัตรูที่เดินออกนอกระยะประชิด' }
      ],
      specials: [
        { name: 'พันธะ 120 ฟุตกับ Chara', tag: 'Campaign Rule', desc: 'ห้ามห่างจาก Chara เกิน 120 ฟุต (24 ช่อง) คอยคุมและประคองเพื่อนร่วมทีม' }
      ]
    },
    {
      match: 'chara',
      displayName: 'Chara',
      subtitle: 'Tiefling · Sorcerer (Draconic Bloodline) Lv.5',
      note: 'พันธะ Ruby–Chara: ห้ามห่างจาก Ruby เกิน 120 ฟุต (24 ช่อง) · มี Sorcery Points',
      actions: [
        { name: 'ร่ายเวท Sorcerer (Lv.1-3)', tag: 'Fireball / Lightning Bolt', desc: 'ปลดล็อกเวท Lv.3 สุดแรง + Cantrip ยิงแรงขึ้น 2 ลูก (เช่น Fire Bolt 2d10)' },
        { name: 'ถ่ายทอดมานาผ่านพันธะ (Mana Transfer)', tag: 'Action · ให้ Ruby', desc: 'จ่าย 1 Action เพื่อมอบ Spell Slot (มานา) ของตัวเองเลเวลไหนก็ได้ไปให้ Ruby (ต้องอยู่ในระยะพันธะ 120 ฟุต)' },
        { name: 'สั่งน้อง Owlbear / ใช้ไอเท็ม', tag: 'Action', desc: 'ร่วมสั่งน้อง Owlbear (1 Action + 1 Bonus) หรือใช้ไอเท็มเวท' }
      ],
      bonusActions: [
        { name: 'Font of Magic (แปลง Slot ↔ Sorcery Points)', tag: '5 Sorcery Pts', desc: 'แลก Spell Slot เป็นแต้ม Sorcery Points หรือสร้าง Spell Slot เพิ่มระหว่างสู้' },
        { name: 'Quickened Spell (Metamagic)', tag: '2 Sorcery Pts', desc: 'เปลี่ยนเวทที่ใช้ Action เป็น Bonus Action (แล้วใช้ Action ร่าย Cantrip ต่อได้!)' }
      ],
      reactions: [
        { name: 'Shield / Counterspell / Absorb Elements', tag: 'Spell Slot', desc: 'กันการโจมตี (+5 AC) หรือขัดเวทศัตรูด้วย Counterspell (Lv.3)' },
        { name: 'Hellish Rebuke (Tiefling)', tag: '1 ครั้ง / Long Rest', desc: 'เมื่อโดนตี สวนไฟเผาศัตรูใน 60 ฟุตทันที (DEX Save, 3d10 Fire)' }
      ],
      specials: [
        { name: 'Draconic Resilience', tag: 'Passive', desc: 'AC พื้นฐาน 13 + DEX (ไม่ต้องใส่เกราะ) และได้ Max HP +1 ต่อเลเวล' }
      ]
    },
    {
      match: 'charv',
      displayName: 'CharV Handsome & Cool',
      subtitle: 'Tiefling · Barbarian (Path of the Berserker) Lv.5',
      note: 'Extra Attack (ตี 2 ครั้ง) · Feat: Great Weapon Master (GWM) · Fast Movement (40 ft.) · เวทสายเลือด Tiefling (ห้ามร่ายตอน Rage)',
      actions: [
        { name: 'Greataxe, +1 (Extra Attack 2 ครั้ง)', tag: '5 ft. · +7 Hit · 1d12+4', desc: 'ฟาดขวานยักษ์ได้ 2 ครั้งต่อ 1 Action (Two-Handed, Cleave · ตอน Rage บวกดาเมจเพิ่ม +2 ทุกฮิต!)' },
        { name: 'Heavy Weapon Mastery (Great Weapon Master)', tag: 'GWM Feat · Heavy', desc: 'ทุกครั้งที่ฟาดโดนด้วย Greataxe +1 ในเทิร์นตัวเอง บวกดาเมจเพิ่ม +Proficiency (+3) (หรือเลือก -5 Hit แลก +10 Dmg ตามกติกา 2014)' },
        { name: 'Handaxe / Javelin (ปาอาวุธ)', tag: '+6 Hit · 1d6+3', desc: 'Handaxe (20/60 ft. · Vex) หรือ Javelin (30/120 ft. · Slow) ใช้ขว้างต่อระยะตอน Rage ได้!' },
        { name: 'Reckless Attack (ประกาศก่อนตีแรก)', tag: 'ได้ Advantage', desc: 'ทอยโจมตี STR ทุกครั้งในเทิร์นนี้ได้ Advantage (แต่ศัตรูตีเราก็ได้ Advantage จนถึงเทิร์นหน้า)' },
        { name: 'เวทสายเลือด Tiefling: Fire Bolt / Thaumaturgy / Darkness', tag: 'ห้ามร่ายตอน Rage', desc: 'Fire Bolt (120 ft, 2d10 Fire) · Thaumaturgy (ปาฏิหาริย์ 30 ft) · Darkness (ม่านความมืดรัศมี 15 ft, Conc., 1 ครั้ง/Long Rest)' },
        { name: 'Grapple / Shove', tag: 'แทน 1 การโจมตี', desc: 'จับล็อกหรือผลักล้ม Prone ด้วย Athletics (ตอน Rage ได้ Advantage STR Check!)' }
      ],
      bonusActions: [
        { name: 'Rage (เข้าโหมดคลั่ง)', tag: '3 ครั้ง / Long Rest', desc: 'ลดดาเมจกายภาพ (Bludgeoning/Piercing/Slashing) ครึ่งหนึ่ง + แถมดาเมจ +2 + Advantage STR' },
        { name: 'Hew (Great Weapon Master)', tag: 'GWM Feat · เมื่อคริ/ฆ่า', desc: 'เมื่อติด Critical Hit หรือฆ่าศัตรูเหลือ 0 HP ใช้ Bonus Action ฟาด Greataxe +1 เต็มแรงเพิ่มได้อีก 1 ครั้ง!' },
        { name: 'Frenzy Attack (Berserker)', tag: 'เมื่ออยู่ใน Frenzy', desc: 'ฟาดอาวุธเพิ่มได้อีก 1 ครั้งด้วย Bonus Action (รวมเป็น 3 ครั้ง/เทิร์น! · หลังจบ Rage ติด Exhaustion 1)' }
      ],
      reactions: [
        { name: 'Hellish Rebuke (Tiefling)', tag: '1 ครั้ง/LR · ห้ามตอน Rage', desc: 'เมื่อโดนศัตรูในระยะ 60 ฟุตตี สวนเปลวไฟนรกเผาทันที (DEX Save, 3d10 Fire / ผ่านโดนครึ่งเดียว)' },
        { name: 'Opportunity Attack', tag: 'Melee', desc: 'ฟันศัตรูที่หนีออกนอกระยะ (ได้โบนัสดาเมจ Rage ด้วย)' }
      ],
      specials: [
        { name: 'Feat: Great Weapon Master (GWM)', tag: 'Feat · Barbarian', desc: 'บวกดาเมจเพิ่มกับอาวุธ Heavy (Greataxe +1) และเมื่อติด Critical Hit หรือฆ่าศัตรูได้ ใช้ Bonus Action ฟาดซ้ำเต็มแรงอีก 1 ครั้ง' },
        { name: 'Danger Sense', tag: 'Passive', desc: 'ได้ Advantage ตอนทอย DEX Save หลบกับดักหรือเวท AoE ที่มองเห็น' },
        { name: 'น้อง Owlbear (Shared Command)', tag: '1 ครั้ง/รอบ ทั้งตี้', desc: 'จ่าย 1 Action + 1 Bonus Action สั่งน้องพุ่งชน ขู่ ปกป้อง หรือคาบลากเพื่อน' }
      ]
    },
    {
      match: 'nepya',
      displayName: 'Nepya',
      subtitle: 'Human · Bard (College of Lore) Lv.5',
      note: 'Font of Inspiration (Bardic Inspiration 1d8 รีเซ็ตทุก Short Rest!) · มี Holy Water 2 ขวด',
      actions: [
        { name: 'ร่ายเวท Bard (Lv.1-3)', tag: 'Control / Support', desc: 'Vicious Mockery (2d4 + Disadv), Hypnotic Pattern, Dissonant Whispers, Faerie Fire, Healing Word' },
        { name: 'ปา Holy Water (น้ำมนต์)', tag: 'ระยะ 20 ฟุต', desc: 'โดน Undead ทำดาเมจ 2d6 Radiant + หยุด Regeneration ของแวมไพร์ 1 เทิร์น' },
        { name: 'โจมตีอาวุธ / Help', tag: 'Action', desc: 'สนับสนุนเพื่อนหรือสั่งน้อง Owlbear' }
      ],
      bonusActions: [
        { name: 'Bardic Inspiration (1d8)', tag: 'รีเซ็ตทุก Short Rest', desc: 'ให้ลูกเต๋า 1d8 กับเพื่อนใน 60 ฟุต เพื่อเอาไปบวก Attack / Ability Check / Saving Throw' },
        { name: 'Healing Word', tag: 'Lv.1+ Slot', desc: 'ปลุกเพื่อนที่ล้มระยะไกล 60 ฟุตด้วย Bonus Action' }
      ],
      reactions: [
        { name: 'Cutting Words (College of Lore)', tag: 'ใช้ 1 Bardic Insp.', desc: 'หักลบ 1d8 ออกจากผลทอย Attack, Damage หรือ Ability Check ของศัตรูใน 60 ฟุตทันที!' },
        { name: 'Opportunity Attack', tag: 'Melee', desc: 'โจมตีศัตรูที่เดินออกนอกระยะ' }
      ],
      specials: [
        { name: 'Jack of All Trades', tag: 'Passive', desc: 'บวกครึ่ง Proficiency ให้ Skill Check ที่ไม่ได้ชำนาญทุกอย่าง (รวมถึงการทอย Initiative ด้วย!)' },
        { name: 'Song of Rest', tag: 'Active · Short Rest', desc: 'บรรเลงบทเพลงพักผ่อน = Short Rest ให้ปาร์ตี้ฟื้น HP (⌊MaxHP/2⌋ + Current HP) และฟื้นสกิล Short Rest ทั้งหมด' }
      ]
    },
    {
      match: 'xin zhao',
      displayName: 'Xin Zhao',
      subtitle: 'Human · Fighter (Champion) Lv.5',
      note: 'Improved Critical (19-20 โจมตีติดคริ!) · Extra Attack (ตี 2 ครั้ง) · Feats: Great Weapon Master + Polearm Master (สายหอก Glaive +1 ระยะ Reach 10 ft.)',
      actions: [
        { name: 'Extra Attack · Glaive, +1 (โจมตี 2 ครั้ง)', tag: 'Reach 10 ft. · Crit 19-20!', desc: 'แทง/ฟาดด้วย Glaive +1 ได้ 2 ครั้งต่อ 1 Action (ทอย 19 หรือ 20 ตอนโจมตี = Critical Hit ทันที!)' },
        { name: 'Heavy Weapon Mastery (Great Weapon Master)', tag: 'GWM Feat · Heavy', desc: 'ทุกครั้งที่โจมตีโดนด้วยอาวุธ Heavy (Glaive +1) ในเทิร์นตัวเอง บวกดาเมจเพิ่ม +Proficiency (+3) (หรือเลือก -5 Hit แลก +10 Dmg ตามกติกา 2014)' },
        { name: 'Dash Attack (พุ่งแทง)', tag: '1 ครั้ง / Short Rest', desc: 'พุ่งเข้าโจมตีศัตรูในระยะ 15 ฟุตทันที' },
        { name: 'Crescent Guard (อันติของ Xin Zhao)', tag: '1 ครั้ง / Short Rest', desc: 'กวาดหอกเลือกศัตรู 1 ตัวให้อยู่ในวงอันติ ส่วนศัตรูตัวอื่นทั้งหมดถูกปัดกระเด็นออก 20 ฟุต · คนที่อยู่นอกระยะ 20 ฟุตไม่สามารถโจมตีหรือยิงเข้าได้ 2 เทิร์น!' },
        { name: 'Action Surge (เร่งแอคชั่นเพิ่ม)', tag: '1 ครั้ง / Short Rest', desc: 'ได้ Action เพิ่มอีก 1 เต็มๆ ในเทิร์นนี้ (รวมตีได้สูงสุด 4 ครั้ง + โบนัสฟาดด้ามหอกอีก 1 = 5 ฮิต!)' },
        { name: 'Grapple / Shove', tag: 'แทน 1 การโจมตี', desc: 'ผลักศัตรูล้ม Prone หรือจับล็อกแล้วแทงซ้ำ' }
      ],
      bonusActions: [
        { name: 'Pole Strike (Polearm Master)', tag: 'PAM Feat · 1d4 + STR', desc: 'หลังใช้ Attack Action ด้วย Glaive +1 ใช้ Bonus Action ฟาดด้ามหอกเพิ่มได้อีก 1 ครั้ง (1d4 + STR Bludgeoning · ติดคริที่ 19-20 และนับคอมโบ 3 ฮิตด้วย!)' },
        { name: 'Hew (Great Weapon Master)', tag: 'GWM Feat · เมื่อคริ/ฆ่า', desc: 'เมื่อติด Critical Hit (19-20!) หรือฆ่าศัตรูเหลือ 0 HP ใช้ Bonus Action ฟาด Glaive +1 เต็มแรงเพิ่มได้อีก 1 ครั้ง!' },
        { name: 'Second Wind (ฮีลตัวเอง)', tag: '1 ครั้ง / Short Rest', desc: 'ฟื้น HP ตัวเองทันที 1d10 + 5 (Fighter Lv)' }
      ],
      reactions: [
        { name: 'Reactive Strike (Polearm Master)', tag: 'PAM Feat · Reach 10 ft.', desc: 'เมื่อศัตรูเดิน "เข้ามา" ในระยะ Reach 10 ฟุตของ Glaive +1 ใช้ Reaction แทงสวนทันที (มีสิทธิ์ติดคริ 19-20!)' },
        { name: 'Opportunity Attack', tag: 'Melee (Crit 19-20)', desc: 'แทงศัตรูที่เดินหนีออกนอกระยะ 10 ฟุตของ Glaive +1' }
      ],
      specials: [
        { name: 'Feat: Great Weapon Master (GWM)', tag: 'Feat · Fighter', desc: 'บวกดาเมจเพิ่มกับอาวุธ Heavy (Glaive +1) และเมื่อติด Critical Hit หรือฆ่าศัตรูได้ สามารถใช้ Bonus Action โจมตีซ้ำเต็มแรงอีก 1 ครั้ง' },
        { name: 'Feat: Polearm Master (PAM)', tag: 'Feat · Fighter', desc: 'ฟาดด้ามหอกเพิ่มด้วย Bonus Action (1d4 + STR) และใช้ Reaction แทงสวนเมื่อศัตรูเดินเข้ามาในระยะ Reach 10 ฟุต' },
        { name: 'Passive Attack (คอมโบ 3 ฮิต)', tag: 'Passive · ทุกๆ 3 ครั้ง', desc: 'ทุกครั้งที่โจมตีครบ 3 ครั้ง ศัตรูต้องทอย CON Save ถ้าไม่ผ่านจะถูก Knock Up ทำให้ Speed = 0 ในเทิร์นหน้าของศัตรูตัวนั้น และ Xin Zhao ฮีลตัวเอง 1d4 + Proficiency (+3)', rollBtn: { sides: 4, count: 1, modifier: 3, label: 'Xin Zhao Passive Heal' } },
        { name: 'Improved Critical (Champion)', tag: '19-20 on Attack', desc: 'ทอย d20 ได้ 19 หรือ 20 เฉพาะตอนโจมตี ติด Critical Hit ทันที (ขึ้น 3D Alert พิเศษทั้งเว็บและ OBS!)' }
      ]
    }
  ];

  function findSheetForChar(char) {
    if (!char) return null;
    const nameLow = String(char.name || '').toLowerCase();
    const matched = CHARACTER_SHEETS.find(s => nameLow.includes(s.match));
    const base = matched ? JSON.parse(JSON.stringify(matched)) : {
      displayName: char.name || 'Adventurer',
      subtitle: char.classSummary || `${char.class || ''} · Lv ${char.level || 1}`,
      note: 'เพิ่มข้อมูลสกิลตัวละครนี้ได้ในไฟล์ public/js/character-abilities.js',
      actions: [{ name: 'Attack / Cast a Spell / Dash / Disengage / Dodge / Help', tag: 'Standard 5e', desc: 'แอคชั่นพื้นฐานของ D&D 5e' }],
      bonusActions: [{ name: 'Off-hand Attack / Bonus Spell / Class Feature', tag: 'Bonus', desc: 'ความสามารถที่ใช้ Bonus Action' }],
      reactions: [{ name: 'Opportunity Attack', tag: 'Melee', desc: 'โจมตีศัตรูที่เดินออกนอกระยะประชิดโดยไม่ Disengage' }],
      specials: []
    };

    // ตรวจหาไอเท็มพิเศษ (เช่น Eye of Vecna, Hand of Vecna, Holy Water) จากกระเป๋า D&D Beyond จริงอัตโนมัติ
    const invNames = (char.inventoryDetails || []).map(i => String(i.name || ''))
      .concat((char.inventory || []).map(n => String(n || '')));
    const detectedItems = [];
    const seenKeys = new Set();
    invNames.forEach(rawName => {
      const low = rawName.toLowerCase();
      Object.entries(SPECIAL_ITEM_DB).forEach(([key, info]) => {
        if (low.includes(key) && !seenKeys.has(key)) {
          seenKeys.add(key);
          detectedItems.push(info);
        }
      });
    });

    // ดึง Magic Items อื่นๆ จาก D&D Beyond มาโชว์ในส่วนไอเท็มด้วย
    (char.inventoryDetails || []).forEach(it => {
      const low = String(it.name || '').toLowerCase();
      const isSpecial = it.magic || (it.rarity && it.rarity !== 'Common') || /(potion|scroll|wand|ring|amulet|cloak|boots|vecna)/i.test(low);
      if (isSpecial && !seenKeys.has(low)) {
        seenKeys.add(low);
        detectedItems.push({
          name: it.qty > 1 ? `${it.name} ×${it.qty}` : it.name,
          cost: it.equipped ? 'Equipped' : 'In Bag',
          tag: it.rarity && it.rarity !== 'Common' ? it.rarity : (it.type || 'Item'),
          desc: 'ดึงอัตโนมัติจากกระเป๋า D&D Beyond ของตัวละครนี้'
        });
      }
    });

    base.detectedItems = detectedItems;
    return base;
  }

  // ท่าพื้นฐาน D&D 5e ที่ผู้เล่นทุกคนทำได้ในทุกเทิร์น (Combat & Exploration)
  const STANDARD_DND_ACTIONS = {
    actions: [
      { name: 'Attack (โจมตี)', tag: 'Action', desc: 'โจมตีประชิดหรือระยะไกล (คนที่ได้ Extra Attack โจมตีได้ 2 ครั้งใน 1 Action)' },
      { name: 'Cast a Spell (ร่ายเวท)', tag: 'Action', desc: 'ร่ายเวทหรือ Cantrip ที่มี Casting Time = 1 Action' },
      { name: 'Ready (เตรียมท่าไว้ก่อน)', tag: 'Action + Reaction', desc: 'กำหนดเงื่อนไขและท่าที่จะทำไว้ล่วงหน้า เมื่อเกิดเงื่อนไขนั้นให้ใช้ Reaction ปล่อยท่าทันที (ถ้าร่ายเวทต้องใช้ Concentration ระหว่างรอ)' },
      { name: 'Dash (เร่งฝีเท้า)', tag: 'Action', desc: 'เพิ่มระยะเดินในเทิร์นนี้เป็น 2 เท่าของ Speed ปัจจุบัน' },
      { name: 'Disengage (ถอยอย่างระวัง)', tag: 'Action', desc: 'เดินออกจากระยะประชิดศัตรูในเทิร์นนี้โดยไม่โดน Opportunity Attack' },
      { name: 'Dodge (ตั้งรับหลบหลีก)', tag: 'Action', desc: 'จนถึงต้นเทิร์นหน้า: ศัตรูที่เรามองเห็นโจมตีเราได้ Disadvantage และเราได้ Advantage ตอนทอย DEX Save' },
      { name: 'Help (ช่วยเหลือเพื่อน)', tag: 'Action', desc: 'ช่วยให้เพื่อนทอย Ability Check หรือ Attack Roll ครั้งถัดไปได้ Advantage (ต้องอยู่ใกล้เป้าหมายใน 5 ฟุตถ้าช่วยโจมตี)' },
      { name: 'Hide (ซ่อนตัว)', tag: 'Action', desc: 'ทอย Stealth แข่ง Passive Perception ศัตรู (ต้องมีที่กำบังหรือมืด) ถ้าซ่อนสำเร็จ ตีครั้งต่อไปได้ Advantage' },
      { name: 'Search / Study (สำรวจ / วิเคราะห์)', tag: 'Action', desc: 'Search: ใช้ Perception/Investigation หาของหรือศัตรูที่ซ่อน · Study: ใช้ Arcana/History/Nature/Religion วิเคราะห์มอนสเตอร์หรือกลไก' },
      { name: 'Influence (เจรจา / ข่มขู่)', tag: 'Action', desc: 'ใช้ Persuasion, Deception, Intimidation หรือ Performance เปลี่ยนท่าที NPC/มอนสเตอร์กลางฉาก' },
      { name: 'Utilize / Use an Object (ใช้สิ่งของ)', tag: 'Action', desc: 'ใช้ไอเท็มพิเศษ กดสวิตช์ ปาน้ำมนต์ ไขกุญแจ หรือดึงคันโยก (เมื่อใช้เกิน 1 อย่างฟรีต่อเทิร์น)' },
      { name: 'Grapple / Shove (จับล็อก / ผลัก)', tag: 'แทน 1 การโจมตี', desc: 'จับศัตรูให้เดินไม่ได้ (Speed = 0) หรือผลักให้ล้ม Prone / ผลักกระเด็น 5 ฟุต' }
    ],
    other: [
      { name: 'Two-Weapon Fighting (ตีมือรอง)', tag: 'Bonus Action', desc: 'เมื่อถืออาวุธ Light สองมือและโจมตีด้วยมือหลัก สามารถใช้ Bonus Action ฟันด้วยมือรองเพิ่มได้ 1 ครั้ง' },
      { name: 'ดื่ม Potion of Healing', tag: 'Bonus Action (2024)', desc: 'ดื่มยาฟื้นเลือดให้ตัวเองด้วย Bonus Action (หรือใช้ Action ป้อนให้เพื่อนที่ล้มอยู่)' },
      { name: 'Opportunity Attack', tag: 'Reaction', desc: 'เมื่อศัตรูที่เรามองเห็นเดินออกนอกระยะโจมตีประชิดโดยไม่ Disengage สามารถใช้ Reaction ตีได้ 1 ครั้ง' },
      { name: 'Movement & Stand Up', tag: 'Movement', desc: 'แบ่งระยะเดินก่อนและหลังทำ Action ได้อิสระ · ลุกจากสถานะ Prone เสียครึ่งหนึ่งของ Speed' },
      { name: 'Free Object Interaction', tag: 'Free · 1 ครั้ง/เทิร์น', desc: 'เปิดประตู ชักดาบ หยิบของจากเข็มขัด หรือส่งของให้เพื่อนได้ฟรี 1 อย่างในเทิร์นตัวเอง (พูดสั้นๆ / ทิ้งของลงพื้น = ฟรี)' }
    ]
  };

  // พจนานุกรมคำอธิบายเวท D&D 5e ภาษาไทยอ่านง่าย (โหลดทันที 0ms สำหรับเวทยอดฮิตของปาร์ตี้)
  const SPELL_TH_DB = {
    'vicious mockery': 'ปล่อยคำเสียดสีที่แฝงมนต์สะกดใส่เป้าหมาย 1 ตัวที่มองเห็นในระยะ 60 ฟุต (ต้องได้ยินเสียงเรา แต่ไม่จำเป็นต้องเข้าใจภาษา) เป้าหมายต้องทอย WIS Save หากไม่ผ่านจะโดนดาเมจ Psychic 1d4 (Lv.5 เป็น 2d4 / Lv.11 เป็น 3d4) และติด Disadvantage ในการโจมตีครั้งถัดไปก่อนจบเทิร์นหน้าของมัน',
    'fire bolt': 'ยิงลูกไฟพุ่งใส่เป้าหมายหรือวัตถุในระยะ 120 ฟุต (Ranged Spell Attack) หากโดนทำดาเมจ Fire 1d10 (Lv.5 เป็น 2d10 / Lv.11 เป็น 3d10) วัตถุไวไฟที่ไม่มีใครสวมใส่จะติดไฟทันที',
    'sacred flame': 'เปลวแสงศักดิ์สิทธิ์พุ่งลงมาใส่เป้าหมาย 1 ตัวที่มองเห็นในระยะ 60 ฟุต เป้าหมายต้องทอย DEX Save (ไม่ได้รับโบนัสจากที่กำบัง Cover) หากไม่ผ่านโดนดาเมจ Radiant 1d8 (Lv.5 เป็น 2d8)',
    'guidance': 'แตะเป้าหมายที่ยินยอม 1 ตัว ก่อนหมดเวลา 1 นาที เป้าหมายสามารถทอย 1d4 บวกเพิ่มเข้ากับ Ability Check 1 ครั้ง (เลือกทอยก่อนหรือหลังเห็นผล d20 ก็ได้) จากนั้นเวทจะจบลง',
    'light': 'แตะวัตถุขนาดไม่เกิน 10 ฟุต ทำให้เปล่งแสงสว่างจ้าในรัศมี 20 ฟุต และแสงสลัวอีก 20 ฟุต นาน 1 ชั่วโมง (เลือกสีแสงได้ตามใจชอบ)',
    'thaumaturgy': 'สร้างปาฏิหาริย์เล็กน้อยในระยะ 30 ฟุต เช่น เสียงดังก้อง 3 เท่า, เปลวไฟเปลี่ยนสี/สั่นไหว, พื้นสั่นเบาๆ, เสียงฟ้าร้อง/เสียงกระซิบ, เปิดปิดประตูที่ไม่ได้ล็อก, หรือเปลี่ยนสีดวงตา (มีผลพร้อมกันได้สูงสุด 3 อย่าง)',
    'mage hand': 'เสกมือวิญญาณลอยได้ในระยะ 30 ฟุต ใช้หยิบของ เปิดประตูที่ไม่ได้ล็อก เทขวด หรือถือของหนักไม่เกิน 10 ปอนด์ (โจมตีหรือใช้ไอเท็มเวทไม่ได้)',
    'prestidigitation': 'เสกกลเวทมนตร์เล็กน้อยในระยะ 10 ฟุต เช่น จุด/ดับไฟเทียน, ทำความสะอาดหรือทำให้เปื้อน, อุ่น/ทำให้เย็น/ปรุงรสอาหาร, ทำสัญลักษณ์, หรือเสกของชิ้นจิ๋วชั่วคราว',
    'minor illusion': 'สร้างเสียงหรือภาพลวงตาของวัตถุขนาดไม่เกิน 5 ฟุตในระยะ 30 ฟุต นาน 1 นาที (สิ่งมีชีวิตที่ตรวจสอบด้วย Investigation ชนะ Spell Save DC จะรู้ว่าเป็นภาพลวงตา)',
    'ray of frost': 'ยิงลำแสงน้ำแข็งระยะ 60 ฟุต (Ranged Spell Attack) โดนทำดาเมจ Cold 1d8 (Lv.5 เป็น 2d8) และลด Speed เป้าหมายลง 10 ฟุตจนถึงต้นเทิร์นหน้าของเรา',
    'shocking grasp': 'ช็อตไฟฟ้าประชิด (Melee Spell Attack · ได้ Advantage หากศัตรูสวมเกราะโลหะ) ทำดาเมจ Lightning 1d8 (Lv.5 เป็น 2d8) และเป้าหมายใช้ Reaction ไม่ได้จนถึงต้นเทิร์นหน้าของมัน',
    'toll the dead': 'เสียงระฆังมรณะดังใส่เป้าหมายในระยะ 60 ฟุต (WIS Save) หากไม่ผ่านโดนดาเมจ Necrotic 1d8 แต่ถ้าเป้าหมายเลือดลดอยู่แล้วจะโดน 1d12 แทน (Lv.5 เป็น 2 ลูก)',
    'mending': 'ซ่อมแซมรอยแตกหรือรอยขาดจุดเดียวบนวัตถุ (ขนาดไม่เกิน 1 ฟุต) ให้กลับมาสมบูรณ์เหมือนเดิมโดยไร้ร่องรอย',
    'message': 'ชี้ไปที่เป้าหมายในระยะ 120 ฟุตแล้วกระซิบข้อความให้ได้ยินเฉพาะเป้าหมายคนนั้น และเป้าหมายสามารถกระซิบตอบกลับมาได้ 1 ครั้ง (ทะลุกำแพงบางได้)',
    'shield': 'ใช้ Reaction เมื่อโดนโจมตีหรือโดน Magic Missile: เพิ่ม +5 AC ทันที (รวมถึงการโจมตีที่เพิ่งโดนด้วย!) และกันดาเมจ Magic Missile ได้ 100% จนถึงต้นเทิร์นหน้าของเรา',
    'absorb elements': 'ใช้ Reaction เมื่อโดนดาเมจธาตุ (Acid, Cold, Fire, Lightning, Thunder): ได้ Resistance ลดดาเมจธาตุนั้นครึ่งหนึ่งจนถึงต้นเทิร์นหน้า และการตีประชิดครั้งแรกในเทิร์นหน้าแถมดาเมจธาตุนั้นเพิ่ม 1d6',
    'magic missile': 'ยิงลูกศรพลังเวท 3 ดอก (Upcast +1 ดอก/เลเวล) ใส่เป้าหมายในระยะ 120 ฟุต โดนแน่นอน 100% ไม่ต้องทอย Hit! ทำดาเมจ Force ดอกละ 1d4+1',
    'bless': 'อวยพรเพื่อนสูงสุด 3 คนในระยะ 30 ฟุต (Upcast +1 คน/เลเวล) ตลอดระยะเวลาสมาธิ 1 นาที ทุกครั้งที่ทอย Attack Roll หรือ Saving Throw ให้บวก 1d4 เพิ่มเข้าไป!',
    'cure wounds': 'แตะเป้าหมายเพื่อฟื้นฟู HP 1d8 + Spellcasting Mod (2024: 2d8 + Mod) · Upcast เพิ่ม 1d8 (หรือ 2d8) ต่อเลเวลช่องเวท · Cleric Life Domain บวกเพิ่มอีก 2 + เลเวลเวท!',
    'healing word': 'ใช้ Bonus Action เอ่ยคำรักษาให้เพื่อนที่มองเห็นในระยะ 60 ฟุต ฟื้นฟู HP 1d4 + Spellcasting Mod (2024: 2d4 + Mod) เหมาะมากสำหรับปลุกเพื่อนที่ล้มอยู่!',
    'guiding bolt': 'ยิงลำแสงเจิดจ้าในระยะ 120 ฟุต (Ranged Spell Attack) ทำดาเมจ Radiant 4d6 และทำให้เป้าหมายเรืองแสง: การโจมตีครั้งถัดไปที่ใส่เป้าหมายนี้ก่อนจบเทิร์นหน้าของเราได้ Advantage!',
    'command': 'ออกคำสั่ง 1 คำใส่เป้าหมายในระยะ 60 ฟุต (WIS Save) เช่น Approach (เดินเข้ามา), Drop (ทิ้งของ), Flee (วิ่งหนี), Grovel (หมอบ Prone), Halt (หยุดนิ่งไม่ทำอะไร) ในเทิร์นถัดไปของมัน',
    'dissonant whispers': 'กระซิบทำนองสยองใส่เป้าหมาย 1 ตัวในระยะ 60 ฟุต (WIS Save) ไม่ผ่านโดนดาเมจ Psychic 3d6 และต้องใช้ Reaction วิ่งหนีออกจากเราทันทีเท่า Speed ของมัน (เปิดโอกาสให้เพื่อนตี Opportunity Attack!)',
    'faerie fire': 'โปรยแสงเรืองรัศมีลูกบาศก์ 20 ฟุตในระยะ 60 ฟุต (DEX Save) ศัตรูที่ไม่ผ่านจะเรืองแสง มองเห็นแม้ล่องหน และการโจมตีใส่พวกมันทั้งหมดได้ Advantage!',
    'tasha\'s hideous laughter': 'ทำให้เป้าหมาย 1 ตัวในระยะ 30 ฟุตหัวเราะจนล้ม Prone และติด Incapacitated (WIS Save ทุกสิ้นเทิร์นและเมื่อโดนดาเมจ)',
    'detect magic': 'สัมผัสรังสีเวทมนตร์รอบตัวในระยะ 30 ฟุต นาน 10 นาที ใช้ Action มองเห็นออร่ารอบวัตถุ/สิ่งมีชีวิตที่มีเวทและรู้ School of Magic ของมัน (ร่ายแบบ Ritual ไม่เสีย Slot ได้)',
    'identify': 'แตะวัตถุเวทมนตร์ 1 ชิ้นเพื่อรู้คุณสมบัติทั้งหมด วิธีใช้ จำนวนชาร์จ และเวทที่ร่ายติดอยู่ (ร่ายแบบ Ritual ไม่เสีย Slot ได้)',
    'find familiar': 'อัญเชิญสัตว์รับใช้วิญญาณ (เช่น นกฮูก แมว ค้างคาว) รับคำสั่งเรา สื่อสารทางจิตระยะ 100 ฟุต มองผ่านตามันได้ และฝากส่งเวทระยะ Touch ผ่านมันได้ (ร่ายแบบ Ritual ได้)',
    'burning hands': 'พ่นเปลวไฟรูปกรวย 15 ฟุต (DEX Save) ทำดาเมจ Fire 3d6 (ผ่านโดนครึ่งเดียว)',
    'chromatic orb': 'ขว้างลูกแก้วธาตุระยะ 90 ฟุต (Ranged Spell Attack) เลือกธาตุได้ (Acid/Cold/Fire/Lightning/Poison/Thunder) ทำดาเมจ 3d8',
    'hellish rebuke': 'ใช้ Reaction เมื่อโดนศัตรูในระยะ 60 ฟุตโจมตี: เปลวไฟนรกพุ่งเผามันทันที (DEX Save) ทำดาเมจ Fire 2d10 (Lv.2 เป็น 3d10 / ผ่านโดนครึ่งเดียว)',
    'misty step': 'ใช้ Bonus Action วาร์ปหายตัวไปโผล่ในช่องว่างที่มองเห็นในระยะ 30 ฟุตทันที (ไม่โดน Opportunity Attack)',
    'spiritual weapon': 'ใช้ Bonus Action เสกอาวุธพลังเวทลอยในระยะ 60 ฟุต (ไม่ใช้ Concentration ในกติกา 2014!) โจมตีด้วย Melee Spell Attack ทำดาเมจ Force 1d8 + Spellcasting Mod และใช้ Bonus Action ขยับ 20 ฟุตแล้วตีซ้ำได้ทุกเทิร์น',
    'lesser restoration': 'แตะเป้าหมาย 1 ตัวเพื่อล้างโรค 1 ชนิด หรือแก้สถานะ Blinded, Deafened, Paralyzed, หรือ Poisoned ทันที',
    'silence': 'สร้างโดมเงียบสนิทรัศมี 20 ฟุตในระยะ 120 ฟุต นาน 10 นาที ข้างในไม่มีเสียงใดๆ ผ่านได้ ป้องกันดาเมจ Thunder และห้ามร่ายเวทที่มีส่วนประกอบเสียง (V) ทั้งหมด (ร่ายแบบ Ritual ได้)',
    'hold person': 'ตรึงร่าง Humanoid 1 ตัวในระยะ 60 ฟุต (WIS Save) หากไม่ผ่านติด Paralyzed เดินและทำอะไรไม่ได้ การโจมตีประชิดใน 5 ฟุตที่โดนจะติด Critical Hit อัตโนมัติ!',
    'invisibility': 'แตะเป้าหมาย 1 ตัวให้ล่องหนนาน 1 ชั่วโมง (จะหลุดทันทีหากเป้าหมายโจมตีหรือร่ายเวท)',
    'mirror image': 'สร้างร่างแยกลวงตา 3 ร่างรอบตัวนาน 1 นาที (ไม่ใช้ Concentration) เวลามีคนโจมตีเรา ให้ทอย d20 เพื่อสุ่มให้ตีโดนร่างแยกแทน!',
    'web': 'สร้างใยแมงมุมหนาทึบลูกบาศก์ 20 ฟุตในระยะ 60 ฟุต (DEX Save) ศัตรูที่ไม่ผ่านติด Restrained ขยับไม่ได้ (ติดไฟได้ง่าย ทำดาเมจ Fire 2d4)',
    'shatter': 'ระเบิดคลื่นเสียงรัศมี 10 ฟุตในระยะ 60 ฟุต (CON Save) ทำดาเมจ Thunder 3d8 (สิ่งมีชีวิตทำจากหิน/โลหะทอย Save ได้ Disadvantage)',
    'scorching ray': 'ยิงลำแสงไฟ 3 เส้นระยะ 120 ฟุต (เลือกยิงตัวเดียวหรือแยกตัวได้) ทอย Ranged Spell Attack แยกทีละเส้น เส้นละ 2d6 Fire',
    'spirit guardians': 'อัญเชิญวิญญาณผู้พิทักษ์หมุนรอบตัวรัศมี 15 ฟุต (เลือกเว้นเพื่อนได้) ศัตรูที่อยู่ในระยะ Speed ลดลงครึ่งหนึ่ง และเมื่อเริ่มเทิร์นหรือเดินเข้ามารัศมีต้องทอย WIS Save โดนดาเมจ Radiant/Necrotic 3d8 (ผ่านโดนครึ่งเดียว)!',
    'mass healing word': 'ใช้ Bonus Action ฮีลเพื่อนสูงสุด 6 คนที่มองเห็นในระยะ 60 ฟุต ฟื้น HP 1d4 + Spellcasting Mod (2024: 2d4 + Mod) · Life Domain บวกเพิ่มอีก 5 HP ทุกคน!',
    'remove curse': 'แตะเป้าหมายหรือวัตถุเพื่อลบล้างคำสาปทั้งหมดที่ติดอยู่ทันที (หากเป็นไอเท็มต้องสาป จะทำให้ถอด/เลิก Attune ได้)',
    'beacon of hope': 'มอบความหวังให้เพื่อนกี่คนก็ได้ในระยะ 30 ฟุต: ได้ Advantage ตอนทอย WIS Save และ Death Save แถมได้รับการฮีลเต็มแม็กซ์ทุกครั้ง (ไม่ต้องทอยเต๋าฮีล เอาแต้มสูงสุดเลย!)',
    'revivify': 'แตะสิ่งมีชีวิตที่เพิ่งตายไม่เกิน 1 นาที (ใช้เพชรมูลค่า 300 gp) ชุบชีวิตกลับมาทันทีด้วย 1 HP!',
    'fireball': 'ยิงลูกไฟระเบิดรัศมี 20 ฟุตในระยะ 150 ฟุต (DEX Save) ทำดาเมจ Fire 8d6 (ผ่านโดนครึ่งเดียว · Upcast +1d6 ต่อเลเวล)',
    'lightning bolt': 'ยิงสายฟ้าเส้นตรงยาว 100 ฟุต กว้าง 5 ฟุต (DEX Save) ทำดาเมจ Lightning 8d6 (ผ่านโดนครึ่งเดียว)',
    'counterspell': 'ใช้ Reaction ขัดขวางศัตรูที่กำลังร่ายเวทในระยะ 60 ฟุต หากเวทศัตรู Lv.3 หรือต่ำกว่า ถูกยกเลิกทันที! (ถ้า Lv.4+ ต้องทอย Ability Check แข่ง DC 10 + เลเวลเวท)',
    'dispel magic': 'ลบล้างเวทมนตร์บนเป้าหมายหรือวัตถุในระยะ 120 ฟุต เวท Lv.3 หรือต่ำกว่าหายทันที (ถ้า Lv.4+ ทอย Ability Check แข่ง DC 10 + เลเวลเวท)',
    'hypnotic pattern': 'สร้างลวดลายแสงสะกดจิตลูกบาศก์ 30 ฟุตในระยะ 120 ฟุต (WIS Save) ศัตรูที่ไม่ผ่านจะติด Charmed, Incapacitated และ Speed = 0 จนกว่าจะโดนตีหรือมีคนมาเขย่าปลุก!',
    'haste': 'เร่งความเร็วเพื่อน 1 คนในระยะ 30 ฟุต: Speed ×2, +2 AC, Advantage DEX Save และได้ Extra Action พิเศษทุกเทิร์น (ตีเพิ่ม 1 ครั้ง / Dash / Disengage / Hide / Use Object) · เตือน: ตอนเวทหมดจะเสีย 1 เทิร์น!',
    'fly': 'แตะเป้าหมาย 1 คนให้บินได้ด้วย Flying Speed 60 ฟุต นานสูงสุด 10 นาที',
    'mind sliver': 'ยิงเข็มพลังจิตแทงสมองเป้าหมายในระยะ 60 ฟุต (INT Save) ไม่ผ่านโดนดาเมจ Psychic 1d6 (Lv.5 เป็น 2d6) และลบ 1d4 จาก Saving Throw ครั้งถัดไปของมันก่อนจบเทิร์นหน้าของเรา!',
    'thunderclap': 'สร้างคลื่นเสียงระเบิดรอบตัวระยะ 5 ฟุต สิ่งมีชีวิตอื่นทุกตัวรอบตัวต้องทอย CON Save ไม่ผ่านโดนดาเมจ Thunder 1d6 (Lv.5 เป็น 2d6 · เสียงดังได้ยินไกล 100 ฟุต)',
    'alarm': 'วางสัญญาณกันขโมยในพื้นที่ลูกบาศก์ 20 ฟุต นาน 8 ชั่วโมง เลือกได้ว่าจะให้ส่งเสียงกระดิ่งดังหรือเตือนในหัวเราเมื่อมีสิ่งมีชีวิตขนาด Tiny ขึ้นไปเข้ามา (ร่ายแบบ Ritual ได้)',
    'catapult': 'ดีดวัตถุน้ำหนัก 1–5 ปอนด์ที่ไม่มีใครถือพุ่งเป็นเส้นตรง 90 ฟุต (DEX Save) ชนเป้าหมายแรกทำดาเมจ Bludgeoning 3d8',
    'charm person': 'สะกดจิต Humanoid 1 ตัวในระยะ 30 ฟุต (WIS Save · ได้ Advantage ถ้ากำลังสู้กันอยู่) ไม่ผ่านจะติด Charmed มองเราเป็นเพื่อนสนิทนาน 1 ชั่วโมง',
    'color spray': 'พ่นแสงสีตระการตารูปกรวย 15 ฟุต ทอย 6d10 เพื่อทำให้ศัตรูที่มี HP น้อยที่สุดในพื้นที่ติด Blinded จนจบเทิร์นหน้าของเรา',
    'comprehend languages': 'เข้าใจภาษาพูดทุกภาษาที่ได้ยิน และอ่านภาษาเขียนทุกภาษาที่แตะต้องได้ (ไม่รวมรหัสลับ) นาน 1 ชั่วโมง (ร่ายแบบ Ritual ได้)',
    'disguise self': 'ปลอมแปลงรูปลักษณ์ เสื้อผ้า อาวุธ และหน้าตาตัวเอง (สูง/เตี้ยเปลี่ยนได้ไม่เกิน 1 ฟุต) นาน 1 ชั่วโมง ไม่ใช้ Concentration',
    'earth tremor': 'กระทืบพื้นให้สั่นสะเทือนรอบตัว 10 ฟุต (DEX Save) ศัตรูไม่ผ่านโดนดาเมจ Bludgeoning 1d6 และล้ม Prone แถมพื้นดินกลายเป็น Difficult Terrain',
    'expeditious retreat': 'ใช้ Bonus Action ทำให้สามารถใช้ Bonus Action กด Dash (วิ่งสองเท่า) ได้ทุกเทิร์นตลอดระยะเวลาสมาธิ 10 นาที',
    'false life': 'เติมพลังเนโครแมนซีให้ตัวเองได้รับ Temporary HP ทันที 1d4 + 4 (2024: 2d4 + 4) นาน 1 ชั่วโมง',
    'feather fall': 'ใช้ Reaction เมื่อมีคนตกจากที่สูง (สูงสุด 5 คนในระยะ 60 ฟุต) ลดความเร็วการตกลงเหลือ 60 ฟุต/รอบ และลงพื้นปลอดภัยไม่โดนดาเมจตกเลย!',
    'floating disk': 'เสกจานพลังเวทลอยสูง 3 ฟุต รับน้ำหนักได้ 500 ปอนด์ ลอยตามหลังเราอัตโนมัติในระยะ 20 ฟุต นาน 1 ชั่วโมง (ร่ายแบบ Ritual ได้)',
    'fog cloud': 'เสกหมอกหนาทึบรัศมี 20 ฟุตในระยะ 120 ฟุต บดบังทัศนวิสัยทั้งหมด (Heavily Obscured) นานสูงสุด 1 ชั่วโมง',
    'grease': 'ราดน้ำมันลื่นพื้นสี่เหลี่ยม 10 ฟุตในระยะ 60 ฟุต (DEX Save) ศัตรูที่อยู่หรือเดินผ่านต้องทอย Save ไม่ผ่านล้ม Prone ทันที (ไม่ใช้ Concentration)',
    'hideous laughter': 'ทำให้เป้าหมาย 1 ตัวในระยะ 30 ฟุตหัวเราะจนล้ม Prone และติด Incapacitated (WIS Save ทุกสิ้นเทิร์นและเมื่อโดนดาเมจ)',
    'ice knife': 'ปามีดน้ำแข็งระยะ 60 ฟุต (Ranged Spell Attack) โดนทำดาเมจ Piercing 1d10 จากนั้นมีดระเบิดรอบตัว 5 ฟุต (DEX Save) ทำดาเมจ Cold 2d6 ทั้งกลุ่ม!',
    'illusory script': 'เขียนข้อความลวงตานาน 10 วัน คนที่เราเลือกจะอ่านเห็นข้อความจริง ส่วนคนอื่นจะเห็นเป็นภาษาแปลกๆ หรือข้อความอื่นแทน (ร่ายแบบ Ritual ได้)',
    'jump': 'แตะเป้าหมาย 1 ตัว เพิ่มระยะกระโดดเป็น 3 เท่า (2024: ใช้ Bonus Action ให้กระโดดได้ 30 ฟุตโดยเสีย Movement แค่ 10 ฟุต) นาน 1 นาที',
    'longstrider': 'แตะเป้าหมาย 1 ตัว เพิ่ม Speed อีก +10 ฟุต นาน 1 ชั่วโมง (ไม่ใช้ Concentration!)',
    'mage armor': 'แตะเป้าหมายที่ไม่ได้ใส่เกราะ เปลี่ยน AC พื้นฐานเป็น 13 + DEX Modifier นาน 8 ชั่วโมง (ไม่ใช้ Concentration!)',
    'protection from evil and good': 'ปกป้องเป้าหมาย 1 ตัวจาก Aberration, Celestial, Elemental, Fey, Fiend และ Undead: พวกมันตีเราได้ Disadvantage และกันการติด Charmed/Frightened/Possessed นาน 10 นาที',
    'ray of sickness': 'ยิงลำแสงพิษระยะ 60 ฟุต (Ranged Spell Attack) ทำดาเมจ Poison 2d8 และเป้าหมายต้องทอย CON Save ไม่ผ่านติด Poisoned จนจบเทิร์นหน้าของเรา',
    'silent image': 'สร้างภาพลวงตาขนาดไม่เกินลูกบาศก์ 15 ฟุตในระยะ 60 ฟุต (ไม่มีเสียง) ใช้ Action ขยับภาพให้ดูสมจริงได้ นาน 10 นาที',
    'sleep': 'ทอย 5d8 ทำให้ศัตรูในรัศมี 20 ฟุต (ระยะ 90 ฟุต) ที่มี HP ต่ำสุดหลับใหลติด Unconscious นาน 1 นาที (2024: WIS Save ติด Incapacitated แล้วหลับ)',
    'speak with animals': 'สื่อสารเข้าใจและพูดคุยกับสัตว์ (Beast) ได้ทุกชนิดนาน 10 นาที (ร่ายแบบ Ritual ได้)',
    'thunderwave': 'ระเบิดคลื่นฟ้าผ่าลูกบาศก์ 15 ฟุตออกจากตัวเรา (CON Save) ทำดาเมจ Thunder 2d8 และผลักศัตรูกระเด็นออกไป 10 ฟุต (ผ่านโดนครึ่งเดียวและไม่กระเด็น)',
    'unseen servant': 'เสกคนรับใช้ล่องหน (STR 2) ในระยะ 60 ฟุต คอยหยิบของ เปิดประตู ทำความสะอาด หรือเทน้ำให้เรานาน 1 ชั่วโมง (ร่ายแบบ Ritual ได้)',
    'acid arrow': 'ยิงลูกศรกรดระยะ 90 ฟุต (Ranged Spell Attack) โดนทำดาเมจ Acid 4d4 ทันที และโดนอีก 2d4 ตอนจบเทิร์นหน้าของเป้าหมาย (ถ้ายิงพลาดยังสาดโดน 2d4)',
    'melf\'s acid arrow': 'ยิงลูกศรกรดระยะ 90 ฟุต (Ranged Spell Attack) โดนทำดาเมจ Acid 4d4 ทันที และโดนอีก 2d4 ตอนจบเทิร์นหน้าของเป้าหมาย (ถ้ายิงพลาดยังสาดโดน 2d4)',
    'aganazzar\'s scorcher': 'พ่นแนวเปลวไฟยาว 30 ฟุต กว้าง 5 ฟุต (DEX Save) ทำดาเมจ Fire 3d8 (ผ่านโดนครึ่งเดียว)',
    'alter self': 'เปลี่ยนร่างกายตัวเองนาน 1 ชั่วโมง เลือกได้ 1 อย่าง: หายใจใต้น้ำ+ว่ายน้ำเท่า Speed, เปลี่ยนหน้าตา/เผ่าพันธุ์จริง, หรือสร้างกรงเล็บอาวุธธรรมชาติ 1d6 (+1 อาวุธเวท)',
    'arcane lock': 'ล็อกประตู หน้าต่าง หรือหีบด้วยเวทมนตร์ถาวร (เราและคนที่ระบุเปิดได้ปกติ แต่คนอื่นงัด/พังต้องบวก DC เพิ่มอีก +10)',
    'arcanist\'s magic aura': 'ปลอมแปลงรังสีเวทมนตร์และชนิดสิ่งมีชีวิตบนตัวเราหรือวัตถุเพื่อหลอกเวทตรวจจับอย่าง Detect Magic นาน 24 ชั่วโมง',
    'nystul\'s magic aura': 'ปลอมแปลงรังสีเวทมนตร์และชนิดสิ่งมีชีวิตบนตัวเราหรือวัตถุเพื่อหลอกเวทตรวจจับอย่าง Detect Magic นาน 24 ชั่วโมง',
    'augury': 'ทำนายผลลัพธ์ของการตัดสินใจภายใน 30 นาทีข้างหน้า ได้คำตอบจาก DM ว่าเป็น Weal (ดี), Woe (ร้าย), ทั้งสองอย่าง หรือไม่ชัดเจน (ร่ายแบบ Ritual ได้)',
    'blindness/deafness': 'ทำให้ศัตรู 1 ตัวในระยะ 30 ฟุต (CON Save) ตาบอด (Blinded) หรือหูหนวก (Deafened) นาน 1 นาที ไม่ใช้ Concentration!',
    'blur': 'ทำให้ร่างเราพร่ามัว ศัตรูทุกตัวที่อาศัยการมองเห็นโจมตีเราได้ Disadvantage ตลอดระยะเวลาสมาธิ 1 นาที',
    'cloud of daggers': 'เสกพายุมีดหมุนลูกบาศก์ 5 ฟุตในระยะ 60 ฟุต ใครที่เริ่มเทิร์นหรือเดินเข้าช่องนั้นโดนดาเมจ Slashing 4d4 ทันที (ไม่ต้องทอย Save!)',
    'continual flame': 'เสกเปลวไฟเวทมนตร์ที่สว่างเท่าคบเพลิงติดวัตถุถาวร ไม่มีควัน ไม่ร้อน และไม่ดับแม้อยู่ใต้น้ำ',
    'darkness': 'สร้างม่านความมืดเวทมนตร์รัศมี 15 ฟุตในระยะ 60 ฟุต (Darkvision ธรรมดามองไม่ทะลุ!) และดับแสงเวท Lv.2 หรือต่ำกว่าทั้งหมด นานสูงสุด 10 นาที',
    'darkvision': 'แตะเป้าหมาย 1 ตัวให้มองเห็นในความมืดระยะ 60 ฟุตได้นาน 8 ชั่วโมง (ไม่ใช้ Concentration)',
    'detect thoughts': 'อ่านความคิดผิวเผินของสิ่งมีชีวิตในระยะ 30 ฟุตได้นาน 1 นาที และเจาะลึกความลับในใจได้ (เป้าหมายทอย WIS Save หากไม่ผ่านเราจะรู้ความลับ แต่เป้าหมายจะรู้ตัว)',
    'dragon\'s breath': 'ใช้ Bonus Action แตะเพื่อน 1 คนให้พ่นลมหายใจมังกรรูปกรวย 15 ฟุตได้ทุกเทิร์น (เลือกธาตุได้ Acid/Cold/Fire/Lightning/Poison · DEX Save · 3d6 ดาเมจ)',
    'dust devil': 'เสกพายุฝุ่นลูกบาศก์ 5 ฟุตในระยะ 60 ฟุต ศัตรูที่จบเทิร์นใกล้มันต้องทอย STR Save โดน 1d8 Bludgeoning และปลิว 10 ฟุต (ใช้ Bonus Action สั่งเคลื่อนที่ได้ 30 ฟุต)',
    'earthbind': 'ตรึงศัตรูที่บินอยู่ในระยะ 300 ฟุต (STR Save) หากไม่ผ่าน Flying Speed เหลือ 0 และร่วงลงพื้นอย่างปลอดภัย',
    'enhance ability': 'แตะเป้าหมาย 1 ตัวเลือกความสามารถ 1 ค่า (STR/DEX/CON/INT/WIS/CHA) ให้ทอย Ability Check ของค่านั้นได้ Advantage ตลอด 1 ชั่วโมง',
    'enlarge/reduce': 'ขยายร่างเป้าหมายให้ใหญ่ขึ้น 1 ขั้น (+1d4 ดาเมจอาวุธ, Adv STR) หรือย่อร่างให้เล็กลง 1 ขั้น (-1d4 ดาเมจ, Disadv STR) นาน 1 นาที',
    'flaming sphere': 'เสกลูกไฟเส้นผ่านศูนย์กลาง 5 ฟุตในระยะ 60 ฟุต ใช้ Bonus Action กลิ้งชนศัตรูได้ 30 ฟุต (DEX Save · 2d6 Fire) และเผาใครก็ตามที่จบเทิร์นติดกับมัน',
    'gentle repose': 'แตะศพเพื่อรักษาสภาพไม่ให้เน่าเปื่อย ไม่ถูกปลุกเป็น Undead และหยุดเวลานับถอยหลังสำหรับเวทชุบชีวิต (เช่น Revivify) นาน 10 วัน (ร่ายแบบ Ritual ได้)',
    'gust of wind': 'เป่าลมพายุแรงเป็นเส้นตรงยาว 60 ฟุต กว้าง 10 ฟุต (STR Save) ผลักศัตรูกระเด็น 15 ฟุต และพัดหมอก/แก๊สกระจายหมด',
    'knock': 'ปลดล็อกประตู หีบ กุญแจมือ หรือเวท Arcane Lock ในระยะ 60 ฟุตทันที (แต่จะมีเสียงเคาะดังก้องได้ยินไกล 300 ฟุต!)',
    'levitate': 'ลอยเป้าหมาย (หนักไม่เกิน 500 ปอนด์) ขึ้นกลางอากาศสูงได้ถึง 20 ฟุต นาน 10 นาที (เป้าหมายที่ไม่ยินยอมทอย CON Save)',
    'locate object': 'รับรู้ทิศทางของวัตถุที่เคยเห็นหรือชนิดวัตถุที่ระบุในรัศมี 1,000 ฟุต นานสูงสุด 10 นาที (แผ่นตะกั่วกั้นได้)',
    'magic mouth': 'ฝากข้อความเสียงไม่เกิน 25 คำไว้บนวัตถุ เมื่อเกิดเงื่อนไขที่ตั้งไว้ ปากเวทมนตร์จะโผล่ขึ้นมาพูดข้อความนั้นทันที (ร่ายแบบ Ritual ได้)',
    'magic weapon': 'ใช้ Bonus Action เสกอาวุธธรรมดาให้กลายเป็นอาวุธเวทมนตร์ +1 Hit และ +1 Damage นาน 1 ชั่วโมง',
    'maximilian\'s earthen grasp': 'เสกมือดินยักษ์ผุดขึ้นจากพื้นในระยะ 30 ฟุต (STR Save) บีบศัตรูทำดาเมจ Bludgeoning 2d6 และจับล็อกติด Restrained!',
    'mind spike': 'แทงพลังจิตใส่เป้าหมายในระยะ 60 ฟุต (WIS Save) ทำดาเมจ Psychic 3d8 และเราจะรู้ตำแหน่งของเป้าหมายตลอดเวลาแม้มันจะล่องหนหรือซ่อนตัว นาน 1 ชั่วโมง',
    'phantasmal force': 'สร้างภาพลวงตาที่สมจริงสุดๆ ในหัวเป้าหมาย 1 ตัวในระยะ 60 ฟุต (INT Save) เป้าหมายเชื่อว่าเป็นของจริง 100% และโดนดาเมจ Psychic 1d6 ทุกเทิร์นจากภาพลวงตานั้น',
    'pyrotechnics': 'ดับไฟธรรมดาในระยะ 60 ฟุตเพื่อเปลี่ยนเป็นพลุแสงทำให้ศัตรูใน 10 ฟุตตาบอด (CON Save) หรือควันหนารัศมี 20 ฟุตบังทัศนวิสัย',
    'ray of enfeeblement': 'ยิงลำแสงอ่อนแรงระยะ 60 ฟุต (Ranged Spell Attack) ศัตรูที่โดนจะทำดาเมจจากการโจมตีที่ใช้ STR ได้แค่ครึ่งเดียว (ทอย CON Save แก้ได้ทุกสิ้นเทิร์น)',
    'rope trick': 'เสกเชือกตั้งตรงขึ้นไปเปิดห้องมิติลับกลางอากาศ (ซ่อนคนได้สูงสุด 8 คน) ปลอดภัยจากศัตรูข้างนอกนาน 1 ชั่วโมง เหมาะมากสำหรับ Short Rest!',
    'see invisibility': 'มองเห็นสิ่งมีชีวิตและวัตถุที่ล่องหน (Invisible) รวมถึงมิติ Ethereal Plane ได้ชัดเหมือนปกติ นาน 1 ชั่วโมง ไม่ใช้ Concentration!',
    'skywrite': 'เขียนข้อความบนก้อนเมฆได้ไม่เกิน 10 คำ ให้คนเห็นทั้งเมืองนาน 1 ชั่วโมง (ร่ายแบบ Ritual ได้)',
    'snilloc\'s snowball swarm': 'ระเบิดลูกบอลหิมะเวทมนตร์รัศมี 5 ฟุตในระยะ 90 ฟุต (DEX Save) ทำดาเมจ Cold 3d6 (ผ่านโดนครึ่งเดียว)',
    'spider climb': 'แตะเป้าหมาย 1 ตัวให้เดินไต่กำแพงและเพดานได้เหมือนแมงมุมโดยไม่ต้องใช้มือจับ นานสูงสุด 1 ชั่วโมง',
    'suggestion': 'ชี้นำเป้าหมาย 1 ตัวในระยะ 30 ฟุต (WIS Save) ให้ทำตามคำสั่งที่ฟังดูสมเหตุสมผล 1–2 ประโยค นานสูงสุด 8 ชั่วโมง (ห้ามสั่งให้ทำร้ายตัวเอง)',
    'warding wind': 'สร้างพายุหมุนรอบตัว 10 ฟุต นาน 10 นาที: ทำให้ศัตรูยิงอาวุธระยะไกลใส่เราได้ Disadvantage, ปัดหมอก/แก๊สออก, และพื้นรอบตัวเป็น Difficult Terrain',
    'zone of truth': 'สร้างเขตแดนแห่งความจริงรัศมี 15 ฟุตในระยะ 60 ฟุต นาน 10 นาที ใครที่อยู่ข้างในต้องทอย CHA Save หากไม่ผ่านจะโกหกไม่ได้เลย (เรารู้ด้วยว่าใครผ่านหรือไม่ผ่าน Save!)',
    'bestow curse': 'แตะศัตรูเพื่อสาป (WIS Save) นาน 1 นาที เลือกผลคำสาปได้: ติด Disadv ค่าพลัง 1 อย่าง, ตีเราได้ Disadv, ต้องทอย WIS Save ทุกเทิร์นไม่งั้นเสียเทิร์นฟรี, หรือเราตีมันแรงขึ้น +1d8 Necrotic!'
  };

  // พจนานุกรมภาษาไทยสำหรับ Feats, Backgrounds และ Racial Traits ทั้งหมดในปาร์ตี้ (โหลดทันที 0ms)
  const TRAIT_TH_DB = {
    // Feats
    'elemental adept': 'เพิ่มค่า INT, WIS หรือ CHA +1 · เลือกธาตุ 1 ชนิด (Acid, Cold, Fire, Lightning หรือ Thunder): เวทที่ร่ายจะทะลุ Resistance ของธาตุนั้น และเวลาทอยเต๋าดาเมจธาตุนั้นถ้าออกเลข 1 ให้นับเป็นเลข 2 แทน!',
    'great weapon master': 'เมื่อโจมตีโดนด้วยอาวุธ Heavy ในเทิร์นตัวเอง บวกดาเมจเพิ่ม +Proficiency Bonus (หรือเลือก -5 Hit แลก +10 Dmg ในกติกา 2014) · และเมื่อติด Critical Hit หรือฆ่าศัตรูเหลือ 0 HP ใช้ Bonus Action ฟาดซ้ำเต็มแรงเพิ่มได้อีก 1 ครั้ง!',
    'polearm master': 'หลังใช้ Attack Action ด้วยอาวุธด้ามยาว (Glaive/Halberd/Spear/Quarterstaff) ใช้ Bonus Action ฟาดด้ามหอกเพิ่มได้ 1 ครั้ง (1d4 + STR) · และเมื่อศัตรูเดินเข้ามาในระยะ Reach สามารถใช้ Reaction แทงสวนทันที!',
    'lucky': 'มีแต้มโชค 3 แต้ม (ฟื้นคืนทุก Long Rest): จ่าย 1 แต้มเพื่อทอย d20 เพิ่มอีก 1 ลูกแล้วเลือกผลที่ดีกว่าตอนทอย Attack / Ability Check / Saving Throw หรือใช้แทรกให้ศัตรูที่ตีเราทอยใหม่ได้!',
    'healer': 'เมื่อใช้ Healer\'s Kit พยุงเพื่อนที่ล้ม (0 HP) เพื่อนจะฟื้นกลับมา 1 HP ทันที · และใช้ Action ใช้ชุดปฐมพยาบาลฮีลเพื่อนได้ 1d6 + 4 + จำนวน Max Hit Dice ของเป้าหมาย (1 ครั้ง/คน ต่อ Short/Long Rest)',
    'telepathic': 'เพิ่ม INT, WIS หรือ CHA +1 · สื่อสารทางจิตกับสิ่งมีชีวิตที่มองเห็นในระยะ 60 ฟุตได้ (ต้องรู้ภาษาอย่างน้อย 1 ภาษา) · และร่ายเวท Detect Thoughts ได้ฟรี 1 ครั้ง/Long Rest โดยไม่เสีย Spell Slot',
    'fey touched': 'เพิ่ม INT, WIS หรือ CHA +1 · เรียนรู้เวท Misty Step และเวท Lv.1 สาย Divination หรือ Enchantment อีก 1 บท ร่ายฟรีได้อย่างละ 1 ครั้ง/Long Rest (และใช้ Spell Slot ร่ายซ้ำได้)',
    'ability score improvement': 'เพิ่มค่าสถานะหลัก (Ability Score) 1 ค่า +2 หรือแบ่งเพิ่ม 2 ค่า ค่าละ +1 (สูงสุดไม่เกิน 20)',
    'hero\'s journey boon': 'พรพิเศษแห่งการเดินทางของวีรบุรุษที่ DM มอบให้ตามเนื้อเรื่องแคมเปญ',
    'dark bargain': 'พันธสัญญาแห่งความมืดที่ตัวละครยอมแลกเปลี่ยนตามเนื้อเรื่องแคมเปญ (ขึ้นกับดุลยพินิจของ DM)',
    // Backgrounds
    'criminal / spy': 'สายลับ/อาชญากร (Criminal Contact): มีเส้นสายที่ไว้ใจได้ในโลกใต้ดิน สามารถส่งและรับข่าวสารผ่านเครือข่ายผู้ส่งสาร กองคาราวาน หรือกะลาสีได้แม้ระยะทางไกลมาก',
    'criminal': 'อาชญากร (Criminal Contact): มีเส้นสายที่ไว้ใจได้ในโลกใต้ดิน สามารถส่งและรับข่าวสารผ่านเครือข่ายมืดได้แม้ระยะทางไกล',
    'sage': 'นักปราชญ์ (Researcher): หากไม่รู้ข้อมูลเรื่องใด มักจะรู้ว่าควรไปค้นหาข้อมูลนั้นได้ที่ไหนหรือจากใคร เช่น ห้องสมุด มหาวิทยาลัย หรือปราชญ์ผู้เชี่ยวชาญ',
    'acolyte': 'นักบวชฝึกหัด (Shelter of the Faithful): ได้รับความเคารพและที่พัก/การรักษาฟรีจากวิหารหรือผู้ศรัทธาในเทพองค์เดียวกัน',
    'soldier': 'ทหาร (Military Rank): มียศทางทหารที่ทหารด้วยกันเคารพ สามารถเข้าถึงค่ายทหารและขอยืมอุปกรณ์พื้นฐานหรือม้าได้ตามสมควร',
    'entertainer': 'ศิลปินนักแสดง (By Popular Demand): หาที่แสดงดนตรี/การแสดงได้เสมอในโรงเตี๊ยมหรือเมืองต่างๆ เพื่อแลกที่พักและอาหารฟรีทุกคืน',
    'outlander': 'คนเถื่อน/นักเดินทางป่า (Wanderer): จำแผนที่และภูมิประเทศได้แม่นยำ และหาอาหารกับน้ำจืดในป่าให้ตัวเองและเพื่อนได้ถึง 6 คนทุกวัน',
    'folk hero': 'วีรบุรุษชาวบ้าน (Rustic Hospitality): ชาวบ้านทั่วไปพร้อมให้ที่หลบซ่อน ที่พัก และช่วยเหลือคุณตราบใดที่คุณไม่เป็นภัยต่อพวกเขา',
    'noble': 'ขุนนาง (Position of Privilege): ได้รับการต้อนรับในสังคมชั้นสูงและสามารถขอเข้าพบขุนนางท้องถิ่นได้ง่ายกว่าคนทั่วไป',
    'guild artisan': 'ช่างฝีมือแห่งสมาคม (Guild Membership): มีสมาคมช่างคอยหนุนหลัง ช่วยจัดหาที่พัก เส้นสายการค้า และให้การช่วยเหลือทางกฎหมายเมื่อจำเป็น',
    // Racial Traits
    'darkvision': 'มองเห็นในที่มืดสนิทเป็นภาพขาว-เทาได้ไกล 60 ฟุต และมองเห็นในแสงสลัวได้ชัดเหมือนแสงสว่างปกติ',
    'hellish resistance': 'สายเลือดอสูร: มี Resistance ลดดาเมจธาตุไฟ (Fire Damage) ที่ได้รับลงครึ่งหนึ่งตลอดเวลา!',
    'infernal legacy': 'มรดกสายเลือดนรก: รู้ Cantrip Thaumaturgy · Lv.3 ร่าย Hellish Rebuke (ระดับ 2) ฟรี 1 ครั้ง/Long Rest · Lv.5 ร่าย Darkness ฟรี 1 ครั้ง/Long Rest (ใช้ CHA เป็นค่าหลัก)',
    'fiendish legacy': 'มรดกสายเลือดอสูร: ได้รับ Resistance ธาตุประจำสายเลือดและเวทประจำตัวที่ปลดล็อกตามเลเวล (Lv.1, Lv.3, Lv.5) ร่ายฟรี 1 ครั้ง/Long Rest',
    'fey ancestry': 'สายเลือดแฟรี่: ได้ Advantage ตอนทอย Saving Throw กันสถานะ Charmed และเวทมนตร์ไม่สามารถทำให้คุณหลับได้!',
    'skill versatility': 'ความสามารถรอบด้านของ Half-Elf: ได้ความชำนาญ (Proficiency) ในทักษะ (Skill) เพิ่มขึ้นอีก 2 อย่างตามที่เลือก',
    'resourceful': 'ได้ Heroic Inspiration ฟรีทุกครั้งหลังจบ Long Rest',
    'skillful': 'ได้ความชำนาญ (Proficiency) ในทักษะ (Skill) เพิ่มขึ้น 1 อย่างตามที่เลือก',
    'versatile': 'ได้รับ Origin Feat เพิ่มขึ้น 1 อย่างตั้งแต่เลเวล 1',
    'otherworldly presence': 'รู้ Cantrip Thaumaturgy ติดตัว (ใช้ INT, WIS หรือ CHA เป็นค่าหลักในการร่าย)'
  };

  // ============================================================
  // 🦉 Find Familiar (D&D 5e Core Rules — 15 PHB Familiars)
  // รูปสัตว์จริงจาก Wikimedia Commons + สแตทและกติกา Core Rules 5e ครบทั้งไทย/อังกฤษ
  // ============================================================
  const FIND_FAMILIAR_RULES = {
    th: [
      'สื่อสารทางจิต (Telepathy): คุยกับ Familiar ทางจิตได้ไกล 100 ฟุต',
      'ยืมตาและหู (Action): ใช้ 1 Action มองผ่านตาและฟังผ่านหูของ Familiar จนถึงต้นเทิร์นถัดไป (ตัวเราเองจะตาบอด/หูหนวกชั่วคราว)',
      'ส่งเวทระยะประชิด (Reaction): เมื่อร่ายเวทระยะ Touch (เช่น Cure Wounds, Shocking Grasp) สามารถให้ Familiar ในระยะ 100 ฟุตใช้ Reaction แตะเป้าหมายแทนได้!',
      'ห้ามใช้ Attack Action: Familiar ทอย Initiative แยกและเดินเองได้ แต่ห้ามกด Attack (ใช้ Help, Dash, Disengage, Dodge, Hide ได้เต็มที่!)',
      'เก็บเข้ามิติลับ (Action): ใช้ 1 Action เก็บ Familiar เข้า Pocket Dimension หรือเรียกกลับมาโผล่ในระยะ 30 ฟุตได้ตลอดเวลา (หากเหลือ 0 HP จะหายไปไม่ทิ้งศพ)'
    ],
    en: [
      'Telepathy: Communicate telepathically with your familiar while within 100 feet.',
      'Share Senses (Action): Use your action to see through your familiar\'s eyes and hear what it hears until the start of your next turn (you are deaf and blind to your own senses).',
      'Deliver Touch Spells (Reaction): When you cast a spell with a range of touch, your familiar (within 100 ft.) can use its reaction to deliver the spell as if it had cast it.',
      'Combat Restrictions: Acts independently with its own initiative, can\'t attack, but can take other actions normally (Help, Dash, Disengage, Dodge, Hide).',
      'Pocket Dimension (Action): Dismiss your familiar into a pocket dimension or cause it to reappear in any unoccupied space within 30 feet (disappears at 0 HP).'
    ]
  };

  const FAMILIAR_DB = [
    {
      id: 'owl',
      name: 'Owl',
      nameTh: 'นกฮูก',
      img: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9e/American_Barn_Owl_%28Tyto_furcata_guatemalae%29%2C_Orange_Walk.jpg/330px-American_Barn_Owl_%28Tyto_furcata_guatemalae%29%2C_Orange_Walk.jpg',
      imgPos: '50% 8%',
      size: 'Tiny', ac: 11, hp: 1, hitDice: '1d4 - 1',
      speed: '5 ft., fly 60 ft.',
      stats: { str: 3, dex: 13, con: 8, int: 2, wis: 12, cha: 7 },
      skills: 'Perception +3, Stealth +3',
      senses: 'Darkvision 120 ft., Passive Perception 13',
      highlightTh: 'Flyby บินหนีไม่โดนตบสวน + บินไว 60 ft + Darkvision 120 ft',
      highlightEn: 'Flyby (no opportunity attacks) + Fly 60 ft. + Darkvision 120 ft.',
      traits: [
        { name: 'Flyby', descTh: 'บินออกจากระยะประชิดของศัตรูโดยไม่โดน Opportunity Attack! (เหมาะมากสำหรับบินไป Help แล้วบินหนี)', descEn: 'The owl doesn\'t provoke opportunity attacks when it flies out of an enemy\'s reach.' },
        { name: 'Keen Hearing and Sight', descTh: 'ได้ Advantage ตอนทอย Wisdom (Perception) ที่อาศัยการฟังหรือการมองเห็น', descEn: 'The owl has advantage on Wisdom (Perception) checks that rely on hearing or sight.' }
      ],
      actions: [
        { name: 'Talons (Reference)', descTh: 'โจมตีประชิด: +3 to hit, ระยะ 5 ฟุต, ดาเมจ 1 Slashing (ตามกฎ Find Familiar ห้ามใช้ Attack Action)', descEn: 'Melee Weapon Attack: +3 to hit, reach 5 ft., 1 slashing damage. (Familiars cannot take the Attack action.)' }
      ]
    },
    {
      id: 'cat',
      name: 'Cat',
      nameTh: 'แมว',
      img: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Siam_lilacpoint.jpg/330px-Siam_lilacpoint.jpg',
      imgPos: '50% 12%',
      size: 'Tiny', ac: 12, hp: 2, hitDice: '1d4',
      speed: '40 ft., climb 30 ft.',
      stats: { str: 3, dex: 15, con: 10, int: 3, wis: 12, cha: 7 },
      skills: 'Perception +3, Stealth +4',
      senses: 'Passive Perception 13',
      highlightTh: 'วิ่งไว 40 ft · ปีนได้ 30 ft · ซ่อนตัวเนียนในเมือง (Stealth +4)',
      highlightEn: '40 ft. speed, 30 ft. climb, Stealth +4, Keen Smell',
      traits: [
        { name: 'Keen Smell', descTh: 'ได้ Advantage ตอนทอย Wisdom (Perception) ที่อาศัยการดมกลิ่น', descEn: 'The cat has advantage on Wisdom (Perception) checks that rely on smell.' }
      ],
      actions: [
        { name: 'Claws (Reference)', descTh: 'โจมตีประชิด: +0 to hit, ระยะ 5 ฟุต, ดาเมจ 1 Slashing (Familiar ห้ามใช้ Attack Action)', descEn: 'Melee Weapon Attack: +0 to hit, reach 5 ft., 1 slashing damage.' }
      ]
    },
    {
      id: 'raven',
      name: 'Raven',
      nameTh: 'อีกา',
      img: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Corvus_corax_clarionensis%2C_Point_Reyes_National_Seashore.jpg/330px-Corvus_corax_clarionensis%2C_Point_Reyes_National_Seashore.jpg',
      size: 'Tiny', ac: 12, hp: 1, hitDice: '1d4 - 1',
      speed: '10 ft., fly 50 ft.',
      stats: { str: 2, dex: 14, con: 8, int: 2, wis: 12, cha: 6 },
      skills: 'Perception +3',
      senses: 'Passive Perception 13',
      highlightTh: 'เลียนเสียงคน/สัตว์ได้ (Mimicry) + บินไว 50 ft',
      highlightEn: 'Mimicry (imitate sounds, Insight DC 10) + Fly 50 ft.',
      traits: [
        { name: 'Mimicry', descTh: 'เลียนเสียงง่ายๆ ที่เคยได้ยิน เช่น เสียงคนกระซิบ เสียงเด็กร้อง หรือเสียงสัตว์ ผู้ฟังต้องทอย Wisdom (Insight) DC 10 ถึงจะรู้ว่าปลอม', descEn: 'The raven can mimic simple sounds it has heard, such as a person whispering, a baby crying, or an animal chittering. A creature that hears the sounds can tell they are imitations with a successful DC 10 Wisdom (Insight) check.' }
      ],
      actions: [
        { name: 'Beak (Reference)', descTh: 'โจมตีประชิด: +4 to hit, ระยะ 5 ฟุต, ดาเมจ 1 Piercing (Familiar ห้ามใช้ Attack Action)', descEn: 'Melee Weapon Attack: +4 to hit, reach 5 ft., 1 piercing damage.' }
      ]
    },
    {
      id: 'hawk',
      name: 'Hawk',
      nameTh: 'เหยี่ยว',
      img: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7c/Red-tailed_Hawk_%2845812546121%29.jpg/330px-Red-tailed_Hawk_%2845812546121%29.jpg',
      imgPos: '50% 22%',
      size: 'Tiny', ac: 13, hp: 1, hitDice: '1d4 - 1',
      speed: '10 ft., fly 60 ft.',
      stats: { str: 5, dex: 16, con: 8, int: 2, wis: 14, cha: 6 },
      skills: 'Perception +4',
      senses: 'Passive Perception 14',
      highlightTh: 'ตาเหยี่ยว Perception +4 (Passive 14) + บินไว 60 ft + AC 13',
      highlightEn: 'Keen Sight, Perception +4 (Passive 14), Fly 60 ft., AC 13',
      traits: [
        { name: 'Keen Sight', descTh: 'ได้ Advantage ตอนทอย Wisdom (Perception) ที่อาศัยการมองเห็น (สอดแนมกลางวันดีเยี่ยม)', descEn: 'The hawk has advantage on Wisdom (Perception) checks that rely on sight.' }
      ],
      actions: [
        { name: 'Talons (Reference)', descTh: 'โจมตีประชิด: +5 to hit, ระยะ 5 ฟุต, ดาเมจ 1 Slashing (Familiar ห้ามใช้ Attack Action)', descEn: 'Melee Weapon Attack: +5 to hit, reach 5 ft., 1 slashing damage.' }
      ]
    },
    {
      id: 'bat',
      name: 'Bat',
      nameTh: 'ค้างคาว',
      img: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/Little_Brown_Myotis_%28cropped%29.JPG/330px-Little_Brown_Myotis_%28cropped%29.JPG',
      imgPos: '50% 22%',
      size: 'Tiny', ac: 12, hp: 1, hitDice: '1d4 - 1',
      speed: '5 ft., fly 30 ft.',
      stats: { str: 2, dex: 15, con: 8, int: 2, wis: 12, cha: 4 },
      skills: 'None',
      senses: 'Blindsight 60 ft., Passive Perception 11',
      highlightTh: 'Blindsight 60 ft ตรวจจับศัตรูล่องหน/ในหมอกมืดได้!',
      highlightEn: 'Blindsight 60 ft. (spots invisible foes) + Echolocation',
      traits: [
        { name: 'Echolocation', descTh: 'ใช้ Blindsight ไม่ได้หากติดสถานะหูหนวก (Deafened)', descEn: 'The bat can\'t use its blindsight while deafened.' },
        { name: 'Keen Hearing', descTh: 'ได้ Advantage ตอนทอย Wisdom (Perception) ที่อาศัยการฟัง', descEn: 'The bat has advantage on Wisdom (Perception) checks that rely on hearing.' }
      ],
      actions: [
        { name: 'Bite (Reference)', descTh: 'โจมตีประชิด: +0 to hit, ระยะ 5 ฟุต, ดาเมจ 1 Piercing (Familiar ห้ามใช้ Attack Action)', descEn: 'Melee Weapon Attack: +0 to hit, reach 5 ft., 1 piercing damage.' }
      ]
    },
    {
      id: 'spider',
      name: 'Spider',
      nameTh: 'แมงมุม',
      img: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/PlatycryptusUndatusFemale.jpg/330px-PlatycryptusUndatusFemale.jpg',
      size: 'Tiny', ac: 12, hp: 1, hitDice: '1d4 - 1',
      speed: '20 ft., climb 20 ft.',
      stats: { str: 2, dex: 14, con: 8, int: 1, wis: 10, cha: 2 },
      skills: 'Stealth +4',
      senses: 'Darkvision 30 ft., Passive Perception 10',
      highlightTh: 'ตัวจิ๋วสุดขีด ไต่เพดาน/ลอดช่องประตูได้ (Spider Climb + Stealth +4)',
      highlightEn: 'Spider Climb (walk on ceilings), Stealth +4, Darkvision 30 ft.',
      traits: [
        { name: 'Spider Climb', descTh: 'ไต่พื้นผิวลำบากและเดินกลับหัวบนเพดานได้โดยไม่ต้องทอย Ability Check', descEn: 'The spider can climb difficult surfaces, including upside down on ceilings, without needing to make an ability check.' },
        { name: 'Web Sense', descTh: 'รู้ตำแหน่งแน่นอนของสิ่งมีชีวิตอื่นที่สัมผัสใยเดียวกัน', descEn: 'While in contact with a web, the spider knows the exact location of any other creature in contact with the same web.' },
        { name: 'Web Walker', descTh: 'ไม่ติดหนืดหรือลดความเร็วเมื่อเดินบนใยแมงมุม', descEn: 'The spider ignores movement restrictions caused by webbing.' }
      ],
      actions: [
        { name: 'Bite (Reference)', descTh: 'โจมตีประชิด: +4 to hit, 1 Piercing + CON Save DC 9 หรือโดน 1d4 Poison (Familiar ห้ามใช้ Attack Action)', descEn: 'Melee Weapon Attack: +4 to hit, 1 piercing damage + DC 9 CON save or 1d4 poison damage.' }
      ]
    },
    {
      id: 'rat',
      name: 'Rat',
      nameTh: 'หนู',
      img: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/44/Brown_Rat_%28Rattus_norvegicus%29.jpg/330px-Brown_Rat_%28Rattus_norvegicus%29.jpg',
      size: 'Tiny', ac: 10, hp: 1, hitDice: '1d4 - 1',
      speed: '20 ft.',
      stats: { str: 2, dex: 11, con: 9, int: 2, wis: 10, cha: 4 },
      skills: 'None',
      senses: 'Darkvision 30 ft., Passive Perception 10',
      highlightTh: 'สอดแนมในท่อระบายน้ำ/คุกใต้ดินแนบเนียน + Keen Smell',
      highlightEn: 'Keen Smell + Darkvision 30 ft. (blends into dungeons)',
      traits: [
        { name: 'Keen Smell', descTh: 'ได้ Advantage ตอนทอย Wisdom (Perception) ที่อาศัยการดมกลิ่น', descEn: 'The rat has advantage on Wisdom (Perception) checks that rely on smell.' }
      ],
      actions: [
        { name: 'Bite (Reference)', descTh: 'โจมตีประชิด: +0 to hit, ระยะ 5 ฟุต, ดาเมจ 1 Piercing (Familiar ห้ามใช้ Attack Action)', descEn: 'Melee Weapon Attack: +0 to hit, reach 5 ft., 1 piercing damage.' }
      ]
    },
    {
      id: 'frog',
      name: 'Frog',
      nameTh: 'กบ',
      img: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/European_tree_frog_%28Hyla_arborea%29_on_hemp-agrimony_%28Eupatorium_cannabinum%29.jpg/330px-European_tree_frog_%28Hyla_arborea%29_on_hemp-agrimony_%28Eupatorium_cannabinum%29.jpg',
      size: 'Tiny', ac: 11, hp: 1, hitDice: '1d4 - 1',
      speed: '20 ft., swim 20 ft.',
      stats: { str: 1, dex: 13, con: 8, int: 1, wis: 8, cha: 3 },
      skills: 'Perception +1, Stealth +3',
      senses: 'Darkvision 30 ft., Passive Perception 11',
      highlightTh: 'หายใจได้ทั้งบนบกและใต้น้ำ (Amphibious) + กระโดดไกล 10 ft',
      highlightEn: 'Amphibious (air & water), Standing Leap 10 ft., Stealth +3',
      traits: [
        { name: 'Amphibious', descTh: 'หายใจได้ทั้งบนบกและใต้น้ำอย่างอิสระ', descEn: 'The frog can breathe air and water.' },
        { name: 'Standing Leap', descTh: 'กระโดดไกลได้ถึง 10 ฟุต และกระโดดสูงได้ถึง 5 ฟุต โดยไม่ต้องวิ่งส่งตัว', descEn: 'The frog\'s long jump is up to 10 feet and its high jump is up to 5 feet, with or without a running start.' }
      ],
      actions: []
    },
    {
      id: 'weasel',
      name: 'Weasel',
      nameTh: 'วีเซิล (พังพอน)',
      img: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e3/Mustela_nivalis_-British_Wildlife_Centre-4.jpg/330px-Mustela_nivalis_-British_Wildlife_Centre-4.jpg',
      size: 'Tiny', ac: 13, hp: 1, hitDice: '1d4 - 1',
      speed: '30 ft.',
      stats: { str: 3, dex: 16, con: 8, int: 2, wis: 12, cha: 3 },
      skills: 'Perception +3, Stealth +5',
      senses: 'Passive Perception 13',
      highlightTh: 'Stealth +5 สูงสุดในบรรดาสัตว์ Familiar + Keen Hearing & Smell',
      highlightEn: 'Stealth +5 (highest), AC 13, Keen Hearing and Smell',
      traits: [
        { name: 'Keen Hearing and Smell', descTh: 'ได้ Advantage ตอนทอย Wisdom (Perception) ที่อาศัยการฟังหรือการดมกลิ่น', descEn: 'The weasel has advantage on Wisdom (Perception) checks that rely on hearing or smell.' }
      ],
      actions: [
        { name: 'Bite (Reference)', descTh: 'โจมตีประชิด: +5 to hit, ระยะ 5 ฟุต, ดาเมจ 1 Piercing (Familiar ห้ามใช้ Attack Action)', descEn: 'Melee Weapon Attack: +5 to hit, reach 5 ft., 1 piercing damage.' }
      ]
    },
    {
      id: 'lizard',
      name: 'Lizard',
      nameTh: 'กิ้งก่า',
      img: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Anole_Lizard_Hilo_Hawaii_edit.jpg/330px-Anole_Lizard_Hilo_Hawaii_edit.jpg',
      size: 'Tiny', ac: 10, hp: 2, hitDice: '1d4',
      speed: '20 ft., climb 20 ft.',
      stats: { str: 2, dex: 11, con: 10, int: 1, wis: 8, cha: 3 },
      skills: 'None',
      senses: 'Darkvision 30 ft., Passive Perception 9',
      highlightTh: 'ปีนกำแพง 20 ft + Darkvision 30 ft + HP 2',
      highlightEn: 'Climb 20 ft., Darkvision 30 ft., HP 2',
      traits: [],
      actions: [
        { name: 'Bite (Reference)', descTh: 'โจมตีประชิด: +0 to hit, ระยะ 5 ฟุต, ดาเมจ 1 Piercing (Familiar ห้ามใช้ Attack Action)', descEn: 'Melee Weapon Attack: +0 to hit, reach 5 ft., 1 piercing damage.' }
      ]
    },
    {
      id: 'crab',
      name: 'Crab',
      nameTh: 'ปู',
      img: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/Carcinus_maenas.jpg/330px-Carcinus_maenas.jpg',
      size: 'Tiny', ac: 11, hp: 2, hitDice: '1d4',
      speed: '20 ft., swim 20 ft.',
      stats: { str: 2, dex: 11, con: 10, int: 1, wis: 8, cha: 2 },
      skills: 'Stealth +2',
      senses: 'Blindsight 30 ft., Passive Perception 9',
      highlightTh: 'Blindsight 30 ft + หายใจได้ทั้งบกและน้ำ (Amphibious)',
      highlightEn: 'Blindsight 30 ft. + Amphibious (air & water)',
      traits: [
        { name: 'Amphibious', descTh: 'หายใจได้ทั้งบนบกและใต้น้ำอย่างอิสระ', descEn: 'The crab can breathe air and water.' }
      ],
      actions: [
        { name: 'Claw (Reference)', descTh: 'โจมตีประชิด: +0 to hit, ระยะ 5 ฟุต, ดาเมจ 1 Bludgeoning (Familiar ห้ามใช้ Attack Action)', descEn: 'Melee Weapon Attack: +0 to hit, reach 5 ft., 1 bludgeoning damage.' }
      ]
    },
    {
      id: 'octopus',
      name: 'Octopus',
      nameTh: 'ปลาหมึก',
      img: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/Octopus2.jpg/330px-Octopus2.jpg',
      size: 'Tiny', ac: 12, hp: 3, hitDice: '1d6',
      speed: '5 ft., swim 30 ft.',
      stats: { str: 4, dex: 15, con: 11, int: 3, wis: 10, cha: 4 },
      skills: 'Perception +2, Stealth +4',
      senses: 'Darkvision 30 ft., Passive Perception 12',
      highlightTh: 'HP 3 สูงสุด + พ่นหมึกพรางตัวใต้น้ำ (Ink Cloud) + กลั้นหายใจบนบก 30 นาที',
      highlightEn: 'HP 3 (highest), Ink Cloud underwater, Hold Breath 30 min',
      traits: [
        { name: 'Hold Breath', descTh: 'อยู่นอกน้ำได้นานถึง 30 นาทีโดยไม่ขาดอากาศ', descEn: 'While out of water, the octopus can hold its breath for 30 minutes.' },
        { name: 'Underwater Camouflage', descTh: 'ได้ Advantage ตอนทอย Dexterity (Stealth) เมื่ออยู่ใต้น้ำ', descEn: 'The octopus has advantage on Dexterity (Stealth) checks made while underwater.' },
        { name: 'Water Breathing', descTh: 'หายใจได้เฉพาะใต้น้ำเท่านั้น', descEn: 'The octopus can breathe only underwater.' }
      ],
      actions: [
        { name: 'Ink Cloud (1 / Short or Long Rest)', descTh: 'พ่นหมึกรัศมี 5 ฟุตใต้น้ำ บดบังการมองเห็น (Heavily Obscured) นาน 1 นาที แล้วใช้ Bonus Action พุ่ง Dash หนีได้ทันที! (ไม่ใช่ Attack Action ใช้ได้!)', descEn: 'A 5-foot-radius cloud of ink extends all around the octopus if it is underwater (heavily obscured for 1 min). After releasing the ink, the octopus can use the Dash action as a bonus action.' },
        { name: 'Tentacles (Reference)', descTh: 'โจมตีประชิด: +4 to hit, 1 Bludgeoning + Grappled DC 10 (Familiar ห้ามใช้ Attack Action)', descEn: 'Melee Weapon Attack: +4 to hit, 1 bludgeoning damage + grappled (escape DC 10).' }
      ]
    },
    {
      id: 'quipper',
      name: 'Quipper',
      nameTh: 'ปลาปิรันย่า (Quipper)',
      img: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/Pygocentrus_nattereri_-_Karlsruhe_Zoo_01.jpg/330px-Pygocentrus_nattereri_-_Karlsruhe_Zoo_01.jpg',
      size: 'Tiny', ac: 13, hp: 1, hitDice: '1d4 - 1',
      speed: '0 ft., swim 40 ft.',
      stats: { str: 2, dex: 16, con: 9, int: 1, wis: 7, cha: 2 },
      skills: 'None',
      senses: 'Darkvision 60 ft., Passive Perception 8',
      highlightTh: 'ว่ายน้ำเร็วที่สุด 40 ft + Darkvision 60 ft + AC 13',
      highlightEn: 'Swim 40 ft. (fastest swimmer), Darkvision 60 ft., AC 13',
      traits: [
        { name: 'Blood Frenzy', descTh: 'ได้ Advantage ตอนโจมตีประชิดใส่ศัตรูที่ HP ไม่เต็ม (สำหรับมอนสเตอร์ทั่วไป)', descEn: 'The quipper has advantage on melee attack rolls against any creature that doesn\'t have all its hit points.' },
        { name: 'Water Breathing', descTh: 'หายใจได้เฉพาะใต้น้ำเท่านั้น', descEn: 'The quipper can breathe only underwater.' }
      ],
      actions: [
        { name: 'Bite (Reference)', descTh: 'โจมตีประชิด: +5 to hit, ระยะ 5 ฟุต, ดาเมจ 1 Piercing (Familiar ห้ามใช้ Attack Action)', descEn: 'Melee Weapon Attack: +5 to hit, reach 5 ft., 1 piercing damage.' }
      ]
    },
    {
      id: 'seahorse',
      name: 'Sea Horse',
      nameTh: 'ม้าน้ำ',
      img: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Hippocampus_hippocampus_%28on_Ascophyllum_nodosum%29.jpg/330px-Hippocampus_hippocampus_%28on_Ascophyllum_nodosum%29.jpg',
      imgPos: '50% 18%',
      size: 'Tiny', ac: 11, hp: 1, hitDice: '1d4 - 1',
      speed: '0 ft., swim 20 ft.',
      stats: { str: 1, dex: 12, con: 8, int: 1, wis: 10, cha: 2 },
      skills: 'None',
      senses: 'Passive Perception 10',
      highlightTh: 'ว่ายน้ำสอดแนมเงียบๆ ใต้น้ำ (Swim 20 ft)',
      highlightEn: 'Water Breathing, Swim 20 ft.',
      traits: [
        { name: 'Water Breathing', descTh: 'หายใจได้เฉพาะใต้น้ำเท่านั้น', descEn: 'The sea horse can breathe only underwater.' }
      ],
      actions: []
    },
    {
      id: 'snake',
      name: 'Poisonous Snake',
      nameTh: 'งูพิษ',
      img: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/Common_European_viper_%28Vipera_berus%29_female_Pieniny.jpg/330px-Common_European_viper_%28Vipera_berus%29_female_Pieniny.jpg',
      size: 'Tiny', ac: 13, hp: 2, hitDice: '1d4',
      speed: '30 ft., swim 30 ft.',
      stats: { str: 2, dex: 16, con: 11, int: 1, wis: 10, cha: 3 },
      skills: 'None',
      senses: 'Blindsight 10 ft., Passive Perception 10',
      highlightTh: 'เลื้อยและว่ายน้ำไว 30 ft + Blindsight 10 ft + AC 13',
      highlightEn: '30 ft. walk & swim, Blindsight 10 ft., AC 13',
      traits: [],
      actions: [
        { name: 'Bite (Reference)', descTh: 'โจมตีประชิด: +5 to hit, 1 Piercing + CON Save DC 10 หรือโดน 2d4 Poison (ผ่านครึ่งเดียว · Familiar ห้ามใช้ Attack Action)', descEn: 'Melee Weapon Attack: +5 to hit, 1 piercing damage + DC 10 CON save or 2d4 poison damage (half on success).' }
      ]
    }
  ];

  window.CharacterAbilities = {
    CHARACTER_SHEETS,
    SPECIAL_ITEM_DB,
    STANDARD_DND_ACTIONS,
    SPELL_TH_DB,
    TRAIT_TH_DB,
    FAMILIAR_DB,
    FIND_FAMILIAR_RULES,
    findSheetForChar
  };
})();
