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
        { name: 'Draconic Resilience', tag: 'Passive', desc: 'AC พื้นฐาน 13 + DEX (ไม่ต้องใส่เกราะ) และได้ Max HP +1 ต่อเลเวล' },
        { name: 'สายเลือดมังกรร้อนขึ้น', tag: 'Story Hook', desc: 'ยิ่งเข้าใกล้ Greenest และลัทธิมังกร เลือดในตัวยิ่งตอบสนองแรงขึ้น' }
      ]
    },
    {
      match: 'charv',
      displayName: 'CharV Handsome & Cool',
      subtitle: 'Tiefling · Barbarian (Path of the Berserker) Lv.5',
      note: 'Extra Attack (ตี 2 ครั้ง/Action) · Fast Movement (+10 ft.) · พี่เลี้ยงน้อง Owlbear',
      actions: [
        { name: 'Greataxe, +1 (Extra Attack 2 ครั้ง)', tag: '5 ft. · +7 Hit · 1d12+4', desc: 'ฟาดขวานยักษ์ได้ 2 ครั้งต่อ 1 Action (Two-Handed, Cleave · ตอน Rage บวกดาเมจเพิ่ม +2 ทุกฮิต!)' },
        { name: 'Fire Bolt (Fiendish Legacy)', tag: '120 ft. · +4 Hit · 2d10 Fire', desc: 'ยิงลูกไฟระยะไกล 120 ฟุต (Cantrip ของสายเลือด Tiefling · ห้ามร่ายระหว่างอยู่ในโหมด Rage)' },
        { name: 'Handaxe / Javelin (ปาอาวุธ)', tag: '+6 Hit · 1d6+3', desc: 'Handaxe (20/60 ft. · Vex) หรือ Javelin (30/120 ft. · Slow) ใช้ขว้างต่อระยะตอน Rage ได้!' },
        { name: 'Reckless Attack (ประกาศก่อนตีแรก)', tag: 'ได้ Advantage', desc: 'ทอยโจมตี STR ทุกครั้งในเทิร์นนี้ได้ Advantage (แต่ศัตรูตีเราก็ได้ Advantage จนถึงเทิร์นหน้า)' },
        { name: 'Grapple / Shove', tag: 'แทน 1 การโจมตี', desc: 'จับล็อกหรือผลักล้ม Prone ด้วย Athletics (ตอน Rage ได้ Advantage STR Check!)' }
      ],
      bonusActions: [
        { name: 'Rage (เข้าโหมดคลั่ง)', tag: '3 ครั้ง / Long Rest', desc: 'ลดดาเมจกายภาพ (Bludgeoning/Piercing/Slashing) ครึ่งหนึ่ง + แถมดาเมจ +2 + Advantage STR' },
        { name: 'Frenzy Attack (Berserker)', tag: 'เมื่ออยู่ใน Frenzy', desc: 'ฟาดอาวุธเพิ่มได้อีก 1 ครั้งด้วย Bonus Action (รวมเป็น 3 ครั้ง/เทิร์น! · หลังจบ Rage ติด Exhaustion 1)' }
      ],
      reactions: [
        { name: 'Opportunity Attack', tag: 'Melee', desc: 'ฟันศัตรูที่หนีออกนอกระยะ (ได้โบนัสดาเมจ Rage ด้วย)' }
      ],
      specials: [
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
        { name: 'Song of Rest', tag: 'Active · Short Rest', desc: 'ร้องเพลงหรือบรรเลงดนตรีระหว่าง Short Rest เพื่อช่วยให้ตัวเองและเพื่อนที่ใช้ Hit Dice ฟื้น HP เพิ่มอีก 1d6' }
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
        { name: 'Crescent Guard (อันติของ Xin Zhao)', tag: '1 ครั้ง / Short Rest', desc: 'กวาดหอกเลือกศัตรู 1 ตัวให้อยู่ในวงอันติ ส่วนศัตรูตัวอื่นทั้งหมดถูกปัดกระเด็นออก 20 ฟุต · คนที่อยู่นอกระยะ 20 ฟุตไม่สามารถโจมตีหรือยิงเข้าได้ 1 เทิร์น!' },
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

  window.CharacterAbilities = {
    CHARACTER_SHEETS,
    SPECIAL_ITEM_DB,
    STANDARD_DND_ACTIONS,
    findSheetForChar
  };
})();
