package db

import (
	"encoding/json"
	"log"
	"school-cms/models"
	"strings"

	"gorm.io/gorm"
)

const ppkLegacyMigrationFlag = "ppk_legacy_migrated_v1"

const ppkLegacyEServicesJSON = `[
  {
    "id": "alumni",
    "title": "ระบบทำเนียบศิษย์เก่า (PPK Alumni)",
    "category": "ศิษย์เก่า & ชุมชน",
    "desc": "ระบบเครือข่ายและฐานข้อมูลศิษย์เก่าโรงเรียนโพนงามพิทยานุกูลทุกรุ่น เพื่อการติดต่อสื่อสารและร่วมพัฒนาโรงเรียน",
    "url": "https://alumni.ppks.ac.th/",
    "image": "/images/banner-alumni.png",
    "manualUrl": "https://www.ppks.ac.th/%e0%b8%84%e0%b8%b9%e0%b9%88%e0%b8%a1%e0%b8%b7%e0%b8%ad%e0%b8%81%e0%b8%b2%e0%b8%a3%e0%b9%83%e0%b8%8a%e0%b9%89%e0%b8%87%e0%b8%b2%e0%b8%99-%e0%b8%a3%e0%b8%b0%e0%b8%9a%e0%b8%9a%e0%b8%97%e0%b8%b3",
    "badge": "เครือข่ายศิษย์เก่า"
  },
  {
    "id": "sgs",
    "title": "ระบบประเมินผลการเรียนออนไลน์ (SGS)",
    "category": "นักเรียน / ครู / ผู้ปกครอง",
    "desc": "Secondary Grading System ระบบประเมินผลการเรียนออนไลน์ ตรวจสอบผลการเรียนและบันทึกคะแนน สพฐ.",
    "url": "https://sgs.bopp-obec.info/",
    "image": "/images/banner-sgs.png",
    "manualUrl": "https://sgs.bopp-obec.info/Data/Manual.zip",
    "badge": "สพฐ. OBEC"
  },
  {
    "id": "semarak",
    "title": "ตู้เสมารักษ์ (รับเรื่องร้องเรียนออนไลน์)",
    "category": "บริการประชาชน & ITA",
    "desc": "ช่องทางอิเล็กทรอนิกส์สำหรับนักเรียน ผู้ปกครอง และประชาชนในการส่งข้อเสนอแนะ ร้องเรียน หรือสอบถามข้อมูลอย่างโปร่งใส",
    "url": "https://www.ppks.ac.th/?page_id=768",
    "image": "/images/banner-semarak.png",
    "manualUrl": "https://www.ppks.ac.th/%e0%b8%84%e0%b8%b9%e0%b9%88%e0%b8%a1%e0%b8%b7%e0%b8%ad%e0%b8%81%e0%b8%b2%e0%b8%a3%e0%b9%83%e0%b8%8a%e0%b9%89%e0%b8%87%e0%b8%b2%e0%b8%99-%e0%b8%95%e0%b8%b9%e0%b9%89%e0%b9%80%e0%b8%aa%e0%b8%a1",
    "badge": "ITA โปร่งใส"
  },
  {
    "id": "pp5",
    "title": "ระบบ ปพ.5 ออนไลน์ (PP5 Online)",
    "category": "ครูและบุคลากร",
    "desc": "ระบบบันทึกและประเมินผลการพัฒนาคุณภาพผู้เรียน เอกสาร ปพ.5 ออนไลน์ ประจำชั้นเรียน",
    "url": "https://pp5.ppks.ac.th/",
    "image": "/images/banner-pp5.jpg",
    "manualUrl": null,
    "badge": "ระบบภายในสถานศึกษา"
  },
  {
    "id": "pp1",
    "title": "ระบบ ปพ.1 ออนไลน์ (PP1 Online)",
    "category": "งานทะเบียนและวัดผล",
    "desc": "ระบบบริหารจัดการและจัดทำระเบียนแสดงผลการเรียน ปพ.1 และการออกหลักฐานทางการศึกษา",
    "url": "https://pp1.ppks.ac.th",
    "image": "/images/banner-pp1.jpg",
    "manualUrl": null,
    "badge": "งานทะเบียนวัดผล"
  },
  {
    "id": "pisa",
    "title": "ระบบเตรียมความพร้อม PISA สพฐ.",
    "category": "วิชาการ & นักเรียน",
    "desc": "ระบบส่งเสริมและประเมินสมรรถนะความฉลาดรู้ PISA สำหรับนักเรียนมัธยมศึกษา สพม.มหาสารคาม",
    "url": "https://pisa.ppks.ac.th/",
    "image": "/images/artboard-1.png",
    "manualUrl": null,
    "badge": "สมรรถนะสากล"
  }
]`

const ppkLegacyPersonnelJSON = `{
  "director": {
    "name": "นายวัชรินทร์ ติดวงษา",
    "role": "ผู้อำนวยการโรงเรียนโพนงามพิทยานุกูล",
    "position": "วิทยฐานะ: ผู้อำนวยการชำนาญการพิเศษ",
    "photo": "https://lh3.googleusercontent.com/d/1WakMg6J8vVUHvdQeh8m4XQUV8Ivss0If",
    "quote": "มุ่งมั่นบริหารจัดการสถานศึกษาด้วยหลักธรรมาภิบาล สานต่อศาสตร์พระราชา และพัฒนาศักยภาพผู้เรียนสู่สากล",
    "badges": ["ประธาน กก.สถานศึกษา", "ITA ระดับผ่านดีเยี่ยม"]
  },
  "administrators": [
    {
      "name": "นายดนุพล คำชมภู",
      "role": "หัวหน้ากลุ่มบริหารงานวิชาการ",
      "position": "ครูชำนาญการพิเศษ",
      "photo": "https://lh3.googleusercontent.com/d/1ZtrK9xN5PWOs8q3o3mKKVhr27z1uR1jE",
      "group": "กลุ่มบริหารงานวิชาการ",
      "badge": "ฝ่ายวิชาการ",
      "duties": [
        "หลักสูตรต้านทุจริตศึกษา & หลักสูตรสถานศึกษา",
        "Active Learning & นวัตกรรมการสอน",
        "งานวัดผล ประเมินผล และงานทะเบียน",
        "การประเมินสมรรถนะความฉลาดรู้ PISA"
      ]
    },
    {
      "name": "นายปรมินทร์ อัตตะเนย์",
      "role": "หัวหน้ากลุ่มบริหารงานบุคคล",
      "position": "ครูชำนาญการ",
      "photo": "https://lh3.googleusercontent.com/d/1yAelLsHVAtH0LZj46MUAze8YxPgU40rZ",
      "group": "กลุ่มบริหารงานบุคคล",
      "badge": "ฝ่ายบุคคล",
      "duties": [
        "วินัยและการรักษาวินัยครูและบุคลากร",
        "การพัฒนาข้าราชการครูสู่ความเป็นเลิศ (วPA)",
        "ระบบดูแลช่วยเหลือนักเรียนรอบด้าน",
        "กิจการนักเรียนและส่งเสริมประชาธิปไตย"
      ]
    },
    {
      "name": "นายโยธิน อสุริยิน",
      "role": "หัวหน้ากลุ่มบริหารงบประมาณ",
      "position": "ครูชำนาญการพิเศษ",
      "photo": "https://lh3.googleusercontent.com/d/1NxZnDVN1P6rrFWaIsbt1kCpEiTFvQ2tU",
      "group": "กลุ่มบริหารงบประมาณ",
      "badge": "ฝ่ายงบประมาณ",
      "duties": [
        "งานแผนงานและนโยบายงบประมาณสถานศึกษา",
        "งานการเงินและบัญชีโปร่งใส ตรวจสอบได้",
        "งานพัสดุ สินทรัพย์ และการจัดซื้อจัดจ้าง",
        "การประเมินคุณธรรมและความโปร่งใส ITA"
      ]
    },
    {
      "name": "นางสาวรัตนาภรณ์ พลกำแหง",
      "role": "หัวหน้ากลุ่มบริหารทั่วไป",
      "position": "ครูชำนาญการ",
      "photo": "https://lh3.googleusercontent.com/d/1VljoUUEydUorcpgsq5Dyn4MSQ1tpnrGP",
      "group": "กลุ่มบริหารงานทั่วไป",
      "badge": "ฝ่ายทั่วไป",
      "duties": [
        "งานอาคารสถานที่และสิ่งแวดล้อม 32 ไร่",
        "งานสารบรรณและธุรการสถานศึกษา",
        "การสร้างความสัมพันธ์กับชุมชนตำบลโพนงาม",
        "ระบบสารสนเทศและการสื่อสารสถานศึกษา"
      ]
    }
  ],
  "teachers": [
    {
      "name": "นายดนุพล คำชมภู",
      "position": "ครูชำนาญการพิเศษ",
      "department": "กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี",
      "subject": "กลุ่มสาระวิทยาศาสตร์ฯ (ฟิสิกส์)",
      "category": "teacher",
      "photo": "https://lh3.googleusercontent.com/d/1ZtrK9xN5PWOs8q3o3mKKVhr27z1uR1jE"
    },
    {
      "name": "นายโยธิน อสุริยิน",
      "position": "ครูชำนาญการพิเศษ",
      "department": "กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี",
      "subject": "กลุ่มสาระวิทยาศาสตร์ฯ (ชีววิทยา)",
      "category": "teacher",
      "photo": "https://lh3.googleusercontent.com/d/1NxZnDVN1P6rrFWaIsbt1kCpEiTFvQ2tU"
    },
    {
      "name": "นางสาวรัตนาภรณ์ พลกำแหง",
      "position": "ครูชำนาญการ",
      "department": "กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี",
      "subject": "กลุ่มสาระวิทยาศาสตร์ฯ (เคมี)",
      "category": "teacher",
      "photo": "https://lh3.googleusercontent.com/d/1VljoUUEydUorcpgsq5Dyn4MSQ1tpnrGP"
    },
    {
      "name": "นายปรมินทร์ อัตตะเนย์",
      "position": "ครูชำนาญการ",
      "department": "กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี",
      "subject": "กลุ่มสาระวิทยาศาสตร์ฯ (คอมพิวเตอร์)",
      "category": "teacher",
      "photo": "https://lh3.googleusercontent.com/d/1yAelLsHVAtH0LZj46MUAze8YxPgU40rZ"
    },
    {
      "name": "นายพงษ์ธนิต โถทอง",
      "position": "ครูชำนาญการ",
      "department": "กลุ่มสาระการเรียนรู้คณิตศาสตร์",
      "subject": "กลุ่มสาระคณิตศาสตร์",
      "category": "teacher",
      "photo": "https://lh3.googleusercontent.com/d/18nuEMOe5gwvFiEgq6mpbE5cej8lT5sWO"
    },
    {
      "name": "นางปริญญาพร อัตตะเนย์",
      "position": "ครู ค.ศ.1",
      "department": "กลุ่มสาระการเรียนรู้ภาษาไทย",
      "subject": "กลุ่มสาระภาษาไทย",
      "category": "teacher",
      "photo": "https://lh3.googleusercontent.com/d/1EZ0hZo-Pv9zuFNgBt2_xnaWqMA4sEZlZ"
    },
    {
      "name": "นายเกียรติยศ ชมเชย",
      "position": "ครูผู้ช่วย",
      "department": "กลุ่มสาระการเรียนรู้สุขศึกษาและพลศึกษา",
      "subject": "กลุ่มสาระสุขศึกษาและพลศึกษา",
      "category": "teacher",
      "photo": "https://lh3.googleusercontent.com/d/1ur7WNxXOLPa8exYdg7DwcuHz0VJe8mDn"
    },
    {
      "name": "นายณัฏฐ์วัฒน์ นิลพุฒวรกุล",
      "position": "พนักงานราชการ",
      "department": "กลุ่มสาระการเรียนรู้ศิลปะ",
      "subject": "กลุ่มสาระศิลปะ (ดนตรีศึกษา)",
      "category": "teacher",
      "photo": "https://lh3.googleusercontent.com/d/15kdu2w-4v-Oi_cBFbh4cRlDMyYRe0lLK"
    },
    {
      "name": "นางสาวอโนทัย พึ่งเปี่ยม",
      "position": "ครูอัตราจ้าง",
      "department": "กลุ่มสาระการเรียนรู้สังคมศึกษาฯ",
      "subject": "กลุ่มสาระสังคมศึกษาฯ",
      "category": "teacher",
      "photo": "/uploads/2026/10/1792825721696068022-ai.jfif"
    },
    {
      "name": "นางสาวพิมพิไล ดวงคำรัตน์",
      "position": "ครูธุรการ",
      "department": "ฝ่ายสนับสนุนการศึกษา",
      "subject": "งานสารบรรณ ธุรการ และสารสนเทศ",
      "category": "staff",
      "photo": "https://lh3.googleusercontent.com/d/1U8zqfFv2yb7LMpm0GcZ0QLQSa3soRv-Y"
    },
    {
      "name": "นายบุญเรือง ดวงสุฤทธิ์",
      "position": "นักการภารโรง",
      "department": "ฝ่ายบริการและสนับสนุนการศึกษา",
      "subject": "บริการ อาคารสถานที่ และยานพาหนะ",
      "category": "staff",
      "photo": "/uploads/2026/10/1792825721899201512-ai.jfif"
    }
  ]
}`

const ppkLegacySchoolProfileJSON = `{
  "abbreviation": "พ.พ.ก.",
  "schoolFullName": "โรงเรียนโพนงามพิทยานุกูล",
  "subtitle": "โรงเรียนโพนงามพิทยานุกูล อำเภอโกสุมพิสัย จังหวัดมหาสารคาม",
  "badge": "ข้อมูลสถานศึกษา • โรงเรียนโพนงามพิทยานุกูล",
  "historySubtitle": "รากฐานการศึกษา ภารกิจ อัตลักษณ์ และทิศทางการพัฒนาโรงเรียนโพนงามพิทยานุกูล",
  "historyOriginSubtitle": "จุดเริ่มต้นและวิวัฒนาการของโรงเรียนโพนงามพิทยานุกูล",
  "emblem2d": "/uploads/2026/10/1792825601083477305-ai.png",
  "emblem3d": "/uploads/2026/10/1792825608287537044-ai.png",
  "emblemMeaning": "คบเพลิงและจักร หมายถึง แสงสว่างแห่งชีวิต และการปรับปรุงเปลี่ยนแปลงที่ดีขึ้น",
  "colors": {
    "primary": "สีเขียว-ขาว",
    "greenDesc": "ความเจริญงอกงาม ความอุดมสมบูรณ์ และความร่มเย็น",
    "whiteDesc": "ความบริสุทธิ์ คุณธรรม จริยธรรม และความซื่อสัตย์สุจริต"
  },
  "paliMotto": {
    "pali": "ปัญญา นรานํ รตนํ",
    "meaning": "ปัญญา คือ ดวงประทีปแก้วของนรชน"
  },
  "motto": "ส่องความรู้คู่คุณธรรมนำชุมชน พัฒนาคนให้รู้คิดจิตสร้างสรรค์",
  "basicMotto": "เรียนดี กีฬาเด่น เน้นคุณธรรม นำชุมชน",
  "vision": "เป็นองค์กรคุณภาพ สืบสานศาสตร์พระราชา จัดการศึกษาสู่ความเป็นเลิศ",
  "visionDesc": "มุ่งเน้นการพัฒนาผู้เรียนให้มีสมรรถนะตามมาตรฐานสากล มีทักษะในศตวรรษที่ 21 ควบคู่คุณธรรมจริยธรรม และน้อมนำหลักปรัชญาของเศรษฐกิจพอเพียงมาปรับใช้",
  "missions": [
    "จัดการศึกษาเพื่อพัฒนาผู้เรียนให้มีคุณภาพตามมาตรฐานการศึกษาขั้นพื้นฐานและทักษะแห่งอนาคต",
    "น้อมนำศาสตร์พระราชาและหลักปรัชญาของเศรษฐกิจพอเพียงมาบูรณาการในการจัดการเรียนรู้",
    "ส่งเสริมคุณธรรม จริยธรรม ธรรมาภิบาล และการป้องกันการทุจริตในสถานศึกษา",
    "พัฒนาระบบการบริหารจัดการด้วยนวัตกรรม PPK SMART Model และเทคโนโลยีดิจิทัล"
  ],
  "historyParagraphs": [
    "โรงเรียนโพนงามพิทยานุกูล อำเภอโกสุมพิสัย จังหวัดมหาสารคาม สังกัดสำนักงานเขตพื้นที่การศึกษามัธยมศึกษาจังหวัดมหาสารคาม (สพม.มหาสารคาม) เดิมมีฐานะเป็น \"สาขาโรงเรียนโกสุมวิทยาสรรค์\"",
    "ก่อตั้งขึ้นเมื่อปี พ.ศ. 2534 โดย นายณรงค์ จันทชุม ผู้อำนวยการโรงเรียนโกสุมวิทยาสรรค์ในขณะนั้น ได้ร่วมกับผู้นำชุมชน นำโดย นายวินัย สมศรีลัย กำนันตำบลโพนงาม พร้อมด้วยผู้ใหญ่บ้านทุกหมู่บ้าน มีมติเห็นชอบร่วมกันในการใช้พื้นที่ดินสาธารณประโยชน์ \"โคกหนองเรือ\" เนื้อที่ 32 ไร่ 3 งาน 72 ตารางวา เป็นสถานที่ตั้งโรงเรียนสาขา",
    "ต่อมาได้รับอนุมัติจากกรมสามัญศึกษาให้ยกฐานะเป็นโรงเรียนเอกเทศอย่างเป็นทางการ เมื่อวันที่ 3 กุมภาพันธ์ พ.ศ. 2538 (คำสั่งกรมสามัญศึกษาที่ 391/2538) และใช้ชื่อว่า \"โรงเรียนโพนงามพิทยานุกูล\" โดยมีอักษรย่อว่า \"พ.พ.ก.\""
  ],
  "milestones": [
    {
      "year": "2534",
      "title": "จัดตั้งสาขาโรงเรียนโกสุมวิทยาสรรค์",
      "desc": "ริเริ่มโดยผู้นำชุมชนกำนันตำบลโพนงามและผู้ใหญ่บ้าน ใช้พื้นที่โคกหนองเรือ 32 ไร่ 3 งาน 72 ตร.ว.",
      "highlight": false
    },
    {
      "year": "2538",
      "title": "ยกฐานะเป็นโรงเรียนเอกเทศ (3 ก.พ. 2538)",
      "desc": "คำสั่งกรมสามัญศึกษาที่ 391/2538 นามโรงเรียนโพนงามพิทยานุกูล อักษรย่อ พ.พ.ก.",
      "highlight": true
    }
  ],
  "summaryBadges": [
    "ที่ดินโคกหนองเรือ 32 ไร่",
    "ยกฐานะ 3 ก.พ. 2538",
    "อักษรย่อ: พ.พ.ก."
  ],
  "managementModel": {
    "title": "รูปแบบการบริหารจัดการสถานศึกษา",
    "desc": "PPK SMART Model (4 ด้าน 12 ตัวชี้วัด)",
    "badge": "SMART"
  },
  "serviceLocation": "ตำบลโพนงาม อำเภอโกสุมพิสัย จังหวัดมหาสารคาม",
  "serviceSchools": [
    "โรงเรียนชุมชนโพนงามโพนสว่าง",
    "โรงเรียนบ้านม่วงใหญ่ดอนน้อยวิทยา",
    "โรงเรียนบ้านดอนจำปาดอนสวรรค์",
    "โรงเรียนบ้านโนนสัง"
  ]
}`

const ppkLegacyHomepageConfig = `{
  "hero": {
    "badge": "โรงเรียนคุณภาพมาตรฐานสากล สพม.มหาสารคาม",
    "heading": "โรงเรียนโพนงามพิทยานุกูล",
    "subheading": "เป็นองค์กรคุณภาพ สืบสานศาสตร์พระราชา จัดการศึกษาสู่ความเป็นเลิศ",
    "primary_cta": "เข้าสู่ระบบ E-Service",
    "primary_url": "eservice",
    "image_url": "/images/hero-banner.jpg"
  },
  "announcement": "ขอเชิญชวนศิษย์เก่าทุกท่านร่วมลงทะเบียนเครือข่ายศิษย์เก่าออนไลน์ (PPK Alumni) เพื่อร่วมพัฒนาโรงเรียน",
  "show_ticker": true,
  "show_slider": true,
  "show_eservices": true,
  "show_recent_news": true,
  "show_trending": true,
  "show_documents": true,
  "show_pride": true,
  "show_gallery": true,
  "show_learning_areas": true,
  "show_director": true,
  "show_campus_explorer": true,
  "show_spatial_story": false,
  "custom_blocks": "[]"
}`

// MigrateLegacyPPKData detects an existing Phon-ngam Pittayanukun School (PPK) database
// and idempotently backfills previously hardcoded values into the settings table without
// overwriting any user-edited values. Fresh generic databases are never modified.
func MigrateLegacyPPKData(database *gorm.DB) {
	if database == nil {
		return
	}

	// 1. Idempotency guard
	var flag models.Setting
	if err := database.Where("key = ?", ppkLegacyMigrationFlag).First(&flag).Error; err == nil && flag.Value == "true" {
		return
	}

	// 2. Detect whether this DB belongs to PPK
	isPPK := false
	var schoolName models.Setting
	if err := database.Where("key = ?", "school_name").First(&schoolName).Error; err == nil {
		if strings.Contains(schoolName.Value, "โพนงาม") {
			isPPK = true
		}
	}
	if !isPPK {
		var schoolWebsite models.Setting
		if err := database.Where("key = ?", "school_website").First(&schoolWebsite).Error; err == nil {
			if strings.Contains(strings.ToLower(schoolWebsite.Value), "ppks.ac.th") {
				isPPK = true
			}
		}
	}

	if !isPPK {
		return
	}

	log.Println("[MIGRATION] Detected legacy PPK database — backfilling white-label settings without overwriting existing values...")

	backfill := []models.Setting{
		{Key: "school_short_name", Value: "พ.พ.ก."},
		{Key: "school_subtitle", Value: "สำนักงานเขตพื้นที่การศึกษามัธยมศึกษาจังหวัดมหาสารคาม"},
		{Key: "school_subtitle_short", Value: "สพม.มหาสารคาม • อ.โกสุมพิสัย"},
		{Key: "school_motto", Value: "ส่องความรู้คู่คุณธรรมนำชุมชน พัฒนาคนให้รู้คิดจิตสร้างสรรค์"},
		{Key: "school_vision", Value: "เป็นองค์กรคุณภาพ สืบสานศาสตร์พระราชา จัดการศึกษาสู่ความเป็นเลิศ"},
		{Key: "school_address", Value: "เลขที่ 3 หมู่ที่ 2 ตำบลโพนงาม อำเภอโกสุมพิสัย จังหวัดมหาสารคาม 44140"},
		{Key: "school_address_note", Value: "(ที่ดินสาธารณประโยชน์โคกหนองเรือ)"},
		{Key: "school_phone", Value: "0-4399-6058"},
		{Key: "school_email", Value: "44012012@ppks.ac.th"},
		{Key: "school_website", Value: "https://www.ppks.ac.th"},
		{Key: "school_office_hours", Value: "จันทร์ – ศุกร์: 08:30 – 16:30 น."},
		{Key: "school_map_query", Value: "โรงเรียนโพนงามพิทยานุกูล โกสุมพิสัย มหาสารคาม"},
		{Key: "school_directions", Value: "ตั้งอยู่ริมถนนทางหลวงชนบทในตำบลโพนงาม สะดวกต่อการเดินทางเชื่อมต่อระหว่างอำเภอโกสุมพิสัย และพื้นที่ใกล้เคียง"},
		{Key: "school_campus_label", Value: "Campus 32 ไร่"},
		{Key: "logo_url", Value: "/uploads/2026/10/1792825601083477305-ai.png"},
		{Key: "favicon_url", Value: "/uploads/2026/10/1792825601083477305-ai.png"},
		{Key: "theme_preset", Value: "emerald"},
		{Key: "theme_primary_color", Value: "#059669"},
		{Key: "theme_secondary_color", Value: "#0D9488"},
		{Key: "e_services_json", Value: ppkLegacyEServicesJSON},
		{Key: "personnel_json", Value: ppkLegacyPersonnelJSON},
		{Key: "school_profile_json", Value: ppkLegacySchoolProfileJSON},
	}

	for _, item := range backfill {
		var existing models.Setting
		err := database.Where("key = ?", item.Key).First(&existing).Error
		if err != nil {
			_ = database.Create(&item).Error
		} else if strings.TrimSpace(existing.Value) == "" {
			_ = database.Model(&existing).Update("value", item.Value).Error
		}
	}

	// Preserve PPK homepage_config and ensure show_campus_explorer defaults to true
	var hp models.Setting
	if err := database.Where("key = ?", "homepage_config").First(&hp).Error; err != nil || strings.TrimSpace(hp.Value) == "" {
		_ = database.Save(&models.Setting{
			Key:   "homepage_config",
			Value: ppkLegacyHomepageConfig,
		}).Error
	} else {
		var rawMap map[string]any
		if unmarshalErr := json.Unmarshal([]byte(hp.Value), &rawMap); unmarshalErr == nil && rawMap != nil {
			changed := false
			if _, ok := rawMap["show_campus_explorer"]; !ok {
				rawMap["show_campus_explorer"] = true
				changed = true
			}
			if _, ok := rawMap["show_director"]; !ok {
				rawMap["show_director"] = true
				changed = true
			}
			if changed {
				if encoded, mErr := json.Marshal(rawMap); mErr == nil {
					_ = database.Save(&models.Setting{
						Key:   "homepage_config",
						Value: string(encoded),
					}).Error
				}
			}
		}
	}

	_ = database.Save(&models.Setting{
		Key:   ppkLegacyMigrationFlag,
		Value: "true",
	}).Error
	log.Println("[MIGRATION] Legacy PPK migration completed.")
}
