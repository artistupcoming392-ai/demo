import { Product, BlogPost, FAQItem } from '../types';

export const initialProducts: Product[] = [
  {
    id: 'seed-grader',
    name: 'Seed Grading Machine',
    tagline: 'High-precision seed cleaning and grading for multi-crop processing.',
    description: 'Our high-precision seed grading machines are designed for cleaning, de-dusting, and grading all types of grains, cereals, pulses, oilseeds, and vegetable seeds. Engineered with dual-aspiration systems and adjustable reciprocating screens, it guarantees supreme purity and accuracy to maximize market value.',
    applications: ['Wheat', 'Rice', 'Paddy', 'Mustard', 'Maize', 'Soybean', 'Pulses', 'Vegetable Seeds', 'Spices'],
    features: ['High grading accuracy', 'Heavy-duty construction', 'Low maintenance', 'Energy efficient', 'Easy operation', 'Long service life'],
    specifications: [
      { name: 'Capacity Model Option', values: ['1 TPH', '2 TPH', '5 TPH', '10 TPH'] },
      { name: 'Electric Motor Brand', values: ['ABB', 'Siemens', 'Crompton Greaves'] },
      { name: 'Mains Electric Voltage', values: ['220V Single-Phase', '415V Three-Phase'] },
      { name: 'Integration Automation Level', values: ['Manual', 'Semi Automatic', 'Fully Automatic'] },
      { name: 'Aspiration System', values: ['Dual aspiration with integrated cyclone dust collector'] },
      { name: 'Vibration Control', values: ['Variable speed screen deck vibration with counter-weights'] },
      { name: 'Sieve Cleaning', values: ['Rubber ball cleaning mechanism to prevent clogging'] }
    ],
    optionsName: 'Available Capacities',
    options: ['1 TPH (Ton Per Hour)', '2 TPH', '5 TPH', '10 TPH'],
    imageUrl: '/src/assets/images/seed_grading_machine_1783438110120.jpg',
    benefits: [
      'Improves germination rate of seed lots by removing light, diseased, and shriveled seeds.',
      'Commands a premium market price for grain traders and exporters due to uniform sizing.',
      'Drastically reduces manual grading labor costs and enhances plant throughout speed.',
      'Adapts easily to any crop size with modular, easily interchanged sieve sizing.'
    ],
    categoryId: 'cat-1'
  },
  {
    id: 'gravity-separator',
    name: 'Gravity Separator Machine',
    tagline: 'Eliminate low-density impurities and damaged grains with adjustable multi-fan technology.',
    description: 'Using advanced aerodynamic fluidization and mechanical deck shaking, our gravity separators sort material of the exact same physical size based on their specific gravity (weight density). It effectively filters out insect-damaged, immature, sprouted, or rotten seeds that conventional screen grading cannot detect.',
    applications: ['Seed Processing', 'Coffee Beans', 'Sesame Seeds', 'Wheat', 'Paddy', 'Corn', 'Pulses'],
    features: ['Removes immature seeds', 'Removes damaged grains', 'High separation accuracy', 'Adjustable air control', 'Easy maintenance'],
    specifications: [
      { name: 'Capacity Model Option', values: ['3 Fan', '5 Fan', '7 Fan'] },
      { name: 'Electric Motor Brand', values: ['ABB', 'Siemens', 'Crompton Greaves'] },
      { name: 'Mains Electric Voltage', values: ['415V Three-Phase'] },
      { name: 'Integration Automation Level', values: ['Semi Automatic', 'Fully Automatic PLC'] },
      { name: 'Fluidization System', values: ['Individually adjustable multi-fan uniform deck fluidization'] },
      { name: 'Deck Oscillations', values: ['Counter-balanced vibration-free mechanical deck'] },
      { name: 'Sieve Deck Mesh', values: ['Interchangeable steel woven wire or synthetic mesh'] }
    ],
    optionsName: 'Available Models',
    options: ['3 Fan (Small capacity)', '5 Fan (Medium capacity)', '7 Fan (High-output processing)'],
    imageUrl: '/src/assets/images/gravity_separator_machine_1783438123813.jpg',
    benefits: [
      'Maximizes seed batch purity to over 99.8%, fully meeting rigid international export criteria.',
      'Cleans inner-decayed and insect-bitten seeds, preventing mold spreading and low shelf life.',
      'Provides exceptional density grading for premium coffee, sesame, and high-value spices.',
      'Robust heavy-duty bearings and drives ensure reliable 24/7 continuous seasonal operation.'
    ],
    categoryId: 'cat-1'
  },
  {
    id: 'apple-grader',
    name: 'Apple Grading Machine',
    tagline: 'Gentle fruit handling with scalable multi-lane diameter sorting systems.',
    description: 'Our fruit grading machines use gentle rotary-roller and soft belt mechanisms to inspect, grade, and organize apples, oranges, and other delicate horticultural produce by physical diameter. Engineered with food-grade steel and soft silicone paddings, it prevents any skin bruising or skin friction damage.',
    applications: ['Apple', 'Orange', 'Kiwi', 'Pear', 'Lemon', 'Guava'],
    features: ['Gentle fruit handling', 'High grading speed', 'Adjustable grading sizes', 'Stainless Steel Rollers', 'Food-grade belts'],
    specifications: [
      { name: 'Capacity Model Option', values: ['Single Lane', 'Double Lane', 'Four Lane'] },
      { name: 'Electric Motor Brand', values: ['ABB', 'Siemens'] },
      { name: 'Mains Electric Voltage', values: ['220V Single-Phase', '415V Three-Phase'] },
      { name: 'Horticulture Safety', values: ['Soft-touch silicone collection belt and padded catch chutes'] },
      { name: 'Sorting Mechanism', values: ['Rotary expandable stainless steel roller sorting rails'] },
      { name: 'Operation Control', values: ['Variable speed regulated gear motor assembly'] }
    ],
    optionsName: 'Available Configurations',
    options: ['15 Inch (Local Orchards)', '24 Inch (Packing Houses)', '32 Inch (Commercial Packers)', 'Single Lane', 'Double Lane (High-volume)'],
    imageUrl: '/src/assets/images/apple_grading_machine_1783438137636.jpg',
    benefits: [
      'Eliminates skin-friction and bruising, ensuring pristine quality and high export grading prices.',
      'Increases post-harvest grading speed by up to 4x compared to manual size sorting.',
      'Creates perfectly uniform crates of fruits, direct-to-retail and premium supermarket-ready.',
      'Simple diameter calibration screw adjustments take less than 10 minutes to switch fruits.'
    ],
    categoryId: 'cat-3'
  },
  {
    id: 'conveyors',
    name: 'Conveyor Systems',
    tagline: 'Heavy-duty material handling conveyors customized for speed and warehouse logistics.',
    description: 'Dhiman Agro Tech manufactures high-capacity material handling conveyors designed to connect processing machinery, load/unload bags, and streamline warehouse dispatch. Custom-fabricated with high-grade steel frames and options for food-grade belts or heavy-duty rollers.',
    applications: ['Grain Warehouses', 'Fruit Packing Plants', 'Seed Processing Facilities', 'Truck Loading & Unloading', 'Flour Mills'],
    features: ['Heavy-duty frame', 'Variable speed', 'Custom length', 'Powder coated', 'Stainless Steel options'],
    specifications: [
      { name: 'Conveyor Type Option', values: ['Belt Conveyor', 'Roller Conveyor', 'Inclined Bag Loader', 'Telescopic Truck Unloader'] },
      { name: 'Electric Motor Brand', values: ['ABB', 'Siemens', 'Crompton Greaves'] },
      { name: 'Mains Electric Voltage', values: ['220V Single-Phase', '415V Three-Phase'] },
      { name: 'Belt / Material Options', values: ['Food-grade PVC', 'Chevron cleated rubber', 'Stainless steel rollers'] },
      { name: 'Height Adjustment', values: ['Manual hydraulic jack', 'Electric power hydraulic lift'] },
      { name: 'Speed Control', values: ['Variable frequency drive (VFD)'] }
    ],
    optionsName: 'Conveyor Types Manufactured',
    options: ['Belt Conveyor', 'Roller Conveyor', 'Loading Conveyor', 'Unloading Conveyor', 'Inclined Conveyor', 'Packing Conveyor'],
    imageUrl: '/src/assets/images/dhiman_agro_hero_1783438096693.jpg',
    benefits: [
      'Cuts manual loading and labor unloading times for 50kg bags by more than 75%.',
      'Maintains continuous, bottleneck-free material flow across different processing stages.',
      'Saves labor strain, preventing workplace lifting injuries and promoting high safety.',
      'Variable-speed drive allows syncing perfectly with processing speed limits of bag packers.'
    ],
    categoryId: 'cat-5'
  },
  {
    id: 'custom-machinery',
    name: 'Custom Agricultural Machinery',
    tagline: 'Bespoke engineering solutions manufactured to your unique crop processing demands.',
    description: 'At Dhiman Agro Tech Co., we understand that every crop variety, geographical location, and warehouse space holds distinct processing challenges. We utilize 25+ years of engineering experience to design and manufacture bespoke agricultural machinery tailormade to your dimensions, capacities, power conditions, and crop varieties.',
    applications: ['Specialty Crop Seeds', 'Dehydration Plants', 'Multi-level Warehouse Plants', 'FPO Cooperative Processing Units', 'Pulse Mills'],
    features: ['Capacity customization', 'Size & layout design', 'Custom color options', 'Voltage adaptation', 'Motor brand specifications', 'Automation levels'],
    specifications: [
      { name: 'Capacity Design Option', values: ['Custom TPH designed to plant layout dimensions'] },
      { name: 'Electric Motor Brands', values: ['ABB', 'Siemens', 'Crompton Greaves', 'Bonfiglioli'] },
      { name: 'Mains Electric Voltage', values: ['220V Single-Phase', '380V Three-Phase', '440V Three-Phase'] },
      { name: 'Automation Options', values: ['Manual push-button panels', 'Semi-automatic control', 'Fully automatic PLC with touch HMI'] },
      { name: 'Paint & Body Finish', values: ['Custom RAL powder coating baked at 200°C'] },
      { name: 'Layout Consulting', values: ['Full facility CAD design and spatial safety reviews'] }
    ],
    optionsName: 'Customizable Parameters',
    options: ['Inlet/Outlet Elevations', 'Motor Brands (ABB/Siemens/Crompton)', 'Automation Level (Manual to PLC Fully Auto)', 'Chassis/Body Paint Colors'],
    imageUrl: '/src/assets/images/dhiman_agro_hero_1783438096693.jpg',
    benefits: [
      'Allows seamless integration into tight, narrow, or pre-existing building structures.',
      'Designed exactly for your specific local crop seeds, preventing damage to fragile hulls.',
      'Matches the exact electricity and motor guidelines of your regional power grid.',
      'Builds the exact capacity you need, helping avoid unnecessary capital over-expenditures.'
    ],
    categoryId: 'cat-9'
  }
];

export const initialBlogPosts: BlogPost[] = [
  {
    id: 'blog-1',
    title: 'How Smart Seed Grading Can Increase Farmer Profitability by 25%',
    excerpt: 'Explore how precision sizing, de-dusting, and sieve selection can elevate seed value, improve germination, and capture export premiums.',
    content: `Precision seed processing is the cornerstone of modern agricultural profitability. For years, smallholder farmers and seed traders in India relied on manual sifting or basic winnowing to clean grain. Today, advanced **Seed Grading Machines** are completely revolutionizing post-harvest economics.

### Why Sizing Matters: The Agronomic View
When you plant seed, uniformity determines everything. A crop field that germinates uniformly makes fertilization, irrigation, and automated harvesting twice as effective. Large, healthy, plump seeds contain richer food reserves. They sprout quicker and withstand pest pressures far better than light, thin, or immature seeds. 

Standard seed grading machines achieve this by sorting crops into identical sizes using sequential mechanical screens. By removing:
1. **Oversized trash**: Stones, stems, pods, and dust.
2. **Undersized impurities**: Immature seeds, broken grains, weed seeds, and sand.

### The Financial Impact: Higher Market Premium
Exporters and flour mills demand uniform raw materials. A batch of wheat or mustard seeds graded to 98% purity commands a **20% to 30% higher market premium** compared to uncleaned field-run batches.

Let us look at a simple financial projection for a processing plant with a 2 TPH (Ton Per Hour) capacity:
- **Raw Field Grain Cost**: ₹20,000 per ton.
- **Grading Costs (Power + Labor)**: ₹500 per ton.
- **Graded Premium Sale Price**: ₹26,000 per ton.
- **Net Incremental Gain**: **₹5,500 per ton!**

Within a single harvesting season, a modern grading machine completely pays off its initial capital investment, turning agricultural wastes into pure, high-yielding, and profitable assets.

---
*Published by Dhiman Agro Tech Engineering Division. For queries on custom sieve configurations, contact our support team today.*`,
    category: 'Technology',
    date: 'July 2, 2026',
    author: 'S. Dhiman, Chief Engineer',
    readTime: '5 min read',
    tags: ['Seed Grading', 'Agri Business', 'Post Harvest', 'Profitability'],
    imageUrl: '/src/assets/images/seed_grading_machine_1783438110120.jpg',
    comments: [
      {
        id: 'c1',
        authorName: 'Manoj Kumar',
        authorCompany: 'Karan Seed Traders',
        content: 'This matches our exact experience. We upgraded to a 2 TPH grading machine last year and our wheat seed export batches have seen almost zero rejections from European buyers!',
        date: 'July 4, 2026'
      }
    ],
    likes: 24
  },
  {
    id: 'blog-2',
    title: 'Understanding Gravity Separation: The Science of Density Sorting',
    excerpt: 'Beyond physical size, density sorting is key to removing hollow or pest-damaged seeds. Discover the physics of fluidization and mechanical shaking.',
    content: `Many agricultural processors face a frustrating challenge: two seeds can look absolutely identical in physical length and width, yet one is a healthy germinating seed while the other is a hollow, insect-bitten shell. 

This is where standard sieve-based graders fail, and where the science of **Gravity Separation** shines.

### The Physics of Fluidization
A Gravity Separator Machine works on two fundamental scientific principles: **fluidization (aerodynamics)** and **mechanical oscillation (shaking)**.

1. **Air Fluidization**: High-speed, highly-controlled fans beneath the deck push air upward through a mesh screens. When grain is fed onto the deck, the upward air pressure holds the seeds in suspension, creating a "fluidized bed."
2. **Layering by Weight**: Heavy, high-density seeds sink through the air stream and touch the mesh deck. Light, hollow, or insect-damaged seeds float on the top layer of this fluidized bed.
3. **Mechanical Separation**: The deck shakes with an eccentric vibrating motion. The heavy seeds touching the deck mesh are guided "up-slope" by friction, while the light floating seeds float "down-slope" due to gravity.

### Removing Immature and Moldy Seeds
Gravity separators are critical for crops that are highly susceptible to inner insects and disease, such as:
- **Coffee Beans**: Separating hollow, black, or mold-laden beans which spoil flavor profiles.
- **Sesame Seeds**: Separating light dust, dead skin, and immature hulls.
- **Spices & Pulses**: Extracting pest-damaged seeds which host mold spores like aflatoxin.

### Perfecting Air and Tilt Adjustments
Operating a gravity separator is a blend of science and craftsmanship. The operator has three critical adjustments to control based on crop humidity and weight:
- **Vibration Frequency**: Controls how fast seeds climb the slope.
- **Air Control Dampers**: Determines the height of fluidization.
- **Deck Tilt Angles (Longitudinal & Transverse)**: Guides the separation split line between heavy, medium (middling), and light fractions.

Investing in a balanced counter-weight gravity separator ensures your certified seed bags achieve unmatched purity, protecting both your brand and crop quality.`,
    category: 'Engineering',
    date: 'June 18, 2026',
    author: 'R. Sharma, Head of R&D',
    readTime: '7 min read',
    tags: ['Gravity Separator', 'Fluidization', 'Engineering', 'Seed Purity'],
    imageUrl: '/src/assets/images/gravity_separator_machine_1783438123813.jpg',
    comments: [
      {
        id: 'c2',
        authorName: 'Suresh Patel',
        authorCompany: 'Narmada Bio-Seeds FPO',
        content: 'Could you explain how sesame seed sorting differs from soybean sorting on a gravity deck? We struggle with lighter chaff.',
        date: 'June 20, 2026'
      }
    ],
    likes: 18
  },
  {
    id: 'blog-3',
    title: 'Pre-Grading Fruit Handling: Preventing Bruising in Post-Harvest Logistics',
    excerpt: 'Delicate fruits like apples and kiwis are prone to post-harvest skin damage. Read how gentle grading design preserves cell integrity and shelf life.',
    content: `When a customer buys an apple in an upscale retail market, they expect a smooth, shiny, and blemish-free skin. Even a tiny 2mm skin bruise can trigger enzyme breakdown, turn brown, and quickly rot the entire fruit box during transport. 

For orchards and packing houses, **fruit handling during size-sorting** is the most sensitive phase of the post-harvest supply chain.

### The Physics of Fruit Bruising
Bruising occurs when fruit impact causes cellular rupture beneath the skin. This can happen from:
- **Free Falls**: Dropping fruit into chutes or packing tables from a height of just 15cm.
- **Friction Drag**: Rough rubber conveyor belts or raw steel guide rails rubbing against delicate skin.
- **Fruit-on-Fruit Impact**: Rapid crowding of fruits at sorting exits.

### How Apple Grading Machines Protect Produce
Modern **Apple Grading Machines** are engineered with a "Gentle-First" philosophy. Unlike rugged grain graders, every contact surface is optimized for tissue care:

1. **Stainless Steel Rotary Rollers**: Instead of sliding, fruit rotates smoothly along expanding, polished steel roller gaps. This eliminates friction drag completely.
2. **Food-Grade Silicone Belts**: Conveyors are lined with soft, certified food-grade materials that absorb micro-vibrations.
3. **Decelerating Catch Chutes**: Sorting exits utilize angled, padded chutes which naturally slow down rolling fruit, preventing hard impacts.
4. **Single and Double Lane Alignment**: Fruits are guided in a single file line, ensuring individual inspection and zero crowding.

### Boosting Post-Harvest Lifespan
By grading fruits gently by diameter, packing houses can immediately carton premium sizes for remote export markets (like Dubai, UK, or USA) where transport takes several weeks. Graded fruits stay fresh longer because their skins are intact, keeping cell structures sealed and safe from fungal spores.

If you are upgrading your fruit orchard processing line, prioritizing gentle roller and belt speeds will instantly reflect in higher wholesale profits and drastically lower decay rates.`,
    category: 'Horticulture',
    date: 'May 29, 2026',
    author: 'Dr. A. Verma, Agri Consultant',
    readTime: '6 min read',
    tags: ['Fruit Grading', 'Apple Sorting', 'Post Harvest', 'Cold Chain'],
    imageUrl: '/src/assets/images/apple_grading_machine_1783438137636.jpg',
    comments: [],
    likes: 15
  },
  {
    id: 'blog-4',
    title: 'Modernizing Seed Processing Plants: Plant Layout & Logistics Guide',
    excerpt: 'Optimizing warehouse layouts, combining conveyors with grading lines, and choosing heavy-duty machinery for zero-downtime operation.',
    content: `Setting up a new seed processing plant or modernizing an old warehouse requires strategic planning. Many operators buy expensive grading machines but suffer from high operating costs due to **poor physical plant layouts** and **inefficient manual material handling**.

A truly profitable plant should run like an automated, continuous, single-flow assembly line.

### The Golden Rule: Continuous Gravity-Flow
In a perfectly optimized seed plant, material moves upward once using an elevator or conveyor, and then flows downwards using gravity through the processing machinery stages:
1. **Intake & Pre-cleaning**: Material is unloaded from trucks via an inclined loading conveyor and fed into a pre-cleaner to extract large dirt and stones.
2. **Fine Grading**: Pre-cleaned seed flows into the **Seed Grading Machine** to split seeds by exact thickness and width.
3. **Density Separation**: The graded heavy fraction flows into the **Gravity Separator** to discard hollow, split, or mold-ridden seeds.
4. **Conveying & Packaging**: Graded seeds are smoothly discharged onto a packing table conveyor, weighed, bagged, and sewn.

### Eliminating the "Bag Carrier" Bottleneck
Many Indian processing mills still rely on manual labor to physically carry 50kg grain sacks from the grader to the warehouse stack. This creates massive labor bottlenecks, slow truck turnarounds, and high daily wages.

Integrating **modular conveyor systems** solves this instantly:
- **Telescopic Loading Conveyors**: Allow direct conveying from the bag-sewing station into the truck cargo beds.
- **Variable-Speed Belt Conveyors**: Sync conveyor speed with your packing speed, ensuring zero manual carrying.

### Selecting Heavy-Duty Machinery
Seasonal crops (like Mustard or Wheat) require seed plants to operate 24 hours a day for 30 to 45 days straight. Any breakdown during this peak window is catastrophic.

When selecting machinery, prioritize **structural durability**:
- Channel-iron frameworks are far superior to light angle-iron frames.
- Look for branded, energy-efficient induction motors (like Siemens or Crompton Greaves) to withstand erratic agricultural voltage dips.
- Ensure the supplier offers modular spare parts (sieves, screens, bearings) that are quickly replaceable on-site.

Optimizing your plant's layout and integrating smart conveyors will reduce power consumption by up to 20% and double your daily dispatch capacity.`,
    category: 'Industry Insights',
    date: 'April 15, 2026',
    author: 'K. Singh, Plant Operations Advisor',
    readTime: '9 min read',
    tags: ['Plant Layout', 'Conveyors', 'Agri Logistics', 'Automation'],
    imageUrl: '/src/assets/images/dhiman_agro_hero_1783438096693.jpg',
    comments: [],
    likes: 31
  }
];

export const initialFAQs: FAQItem[] = [
  {
    id: 'faq-1',
    question: 'Can you customize agricultural machines based on our warehouse size or specific crop requirements?',
    answer: 'Yes, customization is one of our primary specialties. We manufacture machines according to customer specifications, including custom capacity limits (1 TPH to 15+ TPH), customized input/output heights to match your existing silos or elevations, specific local voltage configurations (such as three-phase 415V, single-phase 220V, or international 380V/440V at 50/60Hz), and preferred industrial motor brands like Siemens, ABB, or Crompton Greaves. We can also integrate custom PLC touchscreen automation.',
    category: 'Customization'
  },
  {
    id: 'faq-2',
    question: 'Do you export your agricultural processing machines globally? What is the process?',
    answer: 'Yes! Dhiman Agro Tech Co. is an export-ready manufacturer. We regularly supply distributors, agricultural exporters, and food processing facilities across the USA, Canada, Australia, Europe (Germany, France, Netherlands), the Middle East (Saudi Arabia, UAE, Qatar, Oman), and neighboring countries like Nepal, Bangladesh, and Sri Lanka. We handle heavy-duty seaworthy wooden box packaging, documentation support, and custom clearing coordination for dispatch through primary Indian shipping ports.',
    category: 'Export & Shipping'
  },
  {
    id: 'faq-3',
    question: 'What is the warranty coverage on your seed graders and gravity separators?',
    answer: 'All our standard machines come with a comprehensive 1-Year Structural and Mechanical Warranty. This covers all structural welding, shaft assemblies, drive pulleys, and electronic control panels under normal operating conditions. Branded electric motors carry their respective manufacturers warranty, which we fully coordinate and support. We also provide liftime technical guidance and spare parts availability.',
    category: 'Warranty & Spares'
  },
  {
    id: 'faq-4',
    question: 'Do you provide on-site installation and operation training?',
    answer: 'Absolutely. For processing lines or high-capacity machines, we provide physical on-site installation, line balancing, and operator training by our veteran engineers. For smaller single-unit machines, we provide comprehensive high-definition video manuals, detailed wiring diagrams, and live 1-on-1 video call technical guidance. Our engineering support team is available six days a week.',
    category: 'Installation & Support'
  },
  {
    id: 'faq-5',
    question: 'How do we obtain spare parts (like sieves, screens, or fan belts) after several years of operation?',
    answer: 'We maintain an extensive, permanent inventory of standard consumable parts, including custom-punched steel sieves (round and slot hole designs for all grain varieties), woven wire gravity separator screens, silicone rollers, heavy-duty belts, and bearing housings. Because we manufacture every machine ourselves from raw steel, we can fabricate and dispatch replacement sieves or custom-designed spares within 48 to 72 hours of your request.',
    category: 'Warranty & Spares'
  },
  {
    id: 'faq-6',
    question: 'What quality testing procedures do your machines undergo before dispatch?',
    answer: 'Every single machine undergoes a rigorous quality assurance protocol. This includes: (1) Raw material ultrasonic testing for steel defect detection, (2) CNC dimensional precision checks, (3) Shaft alignment and bearing thermal testing, (4) No-load continuous execution runs for 4 hours to verify vibration balance, and (5) Feed-material performance test runs using actual grains or test fruits before heavy-duty packing.',
    category: 'Quality & Process'
  }
];
