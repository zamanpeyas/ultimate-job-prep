export interface SyllabusTopicItem {
  id: string;
  title: string;
  marks: number | string;
  details?: string;
  completed?: boolean;
  completed_at?: string | null;
}

export interface SyllabusSubject {
  id: string;
  name: string;
  totalMarks?: number | string;
  notes?: string;
  topics: SyllabusTopicItem[];
}

export interface ExamSyllabusPart {
  totalMarks: number | string;
  duration?: string;
  format?: string;
  instructions?: string;
  subjects: SyllabusSubject[];
}

export interface ExamSyllabus {
  id: string;
  title: string;
  shortCode: string;
  organization?: string;
  notes?: string;
  preliminary: ExamSyllabusPart;
  written: ExamSyllabusPart;
  created_at: string;
  updated_at: string;
}

export const DEFAULT_SYLLABUSES: ExamSyllabus[] = [
  {
    id: 'bcs',
    title: 'BCS Examination (46th / 47th BCS)',
    shortCode: 'BCS',
    organization: 'Bangladesh Public Service Commission (BPSC)',
    notes: 'Comprehensive syllabus and marks distribution for BCS Preliminary & Written General Cadre.',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    preliminary: {
      totalMarks: 200,
      duration: '2 Hours',
      format: 'MCQ (0.50 negative marking per incorrect answer)',
      instructions: 'Total 200 questions, each carrying 1 mark. Negative marking: 0.50 per incorrect answer.',
      subjects: [
        {
          id: 'bcs-pre-bangla',
          name: 'Bengali Language & Literature',
          totalMarks: 35,
          topics: [
            {
              id: 'bcs-pre-bn-1',
              title: 'Bengali Grammar & Usage',
              marks: 15,
              details: 'Proper usage and error correction, spelling and sentence validation, terminology, Sandhi, Samas, prefixes and suffixes, phonetics and parts of speech.'
            },
            {
              id: 'bcs-pre-bn-2',
              title: 'Bengali Literature (Ancient & Medieval Periods)',
              marks: 5,
              details: 'Charyapada (poets, language and discovery), Srikrishnakirtana, Mangalkavya, Vaishnava Padavali, Arakan royal court literature.'
            },
            {
              id: 'bcs-pre-bn-3',
              title: 'Bengali Literature (Modern Period - 1801 to Present)',
              marks: 15,
              details: 'Rabindranath Tagore, Kazi Nazrul Islam, Michael Madhusudan Dutt, Bankim Chandra Chattopadhyay, Sarat Chandra, Jasimuddin, Shamsur Rahman, Jibanananda Das, and Liberation War literature.'
            }
          ]
        },
        {
          id: 'bcs-pre-english',
          name: 'English Language & Literature',
          totalMarks: 35,
          topics: [
            {
              id: 'bcs-pre-en-1',
              title: 'Part A: Language & Grammar',
              marks: 20,
              details: 'Parts of Speech, Idioms & Phrases, Clauses & Correction, Subject-Verb Agreement, Voice & Narration, Synonyms & Antonyms.'
            },
            {
              id: 'bcs-pre-en-2',
              title: 'Part B: English Literature',
              marks: 15,
              details: 'Elizabethan Period to Modern Era, Shakespeare (Plays & Characters), Romantic Poets (Wordsworth, Keats, Shelley), Victorian Novelists, Famous Quotes.'
            }
          ]
        },
        {
          id: 'bcs-pre-bangladesh',
          name: 'Bangladesh Affairs',
          totalMarks: 30,
          topics: [
            {
              id: 'bcs-pre-bd-1',
              title: 'History: Ancient Period to 1971 Liberation War',
              marks: 6,
              details: 'Partition of Bengal (1905), 1947 Partition, Language Movement (1952), United Front (1954), 6-Point Charter (1966), 1969 Mass Uprising, and 1971 Liberation War & Independence.'
            },
            {
              id: 'bcs-pre-bd-2',
              title: 'Agriculture, Economy, Industry & Commerce',
              marks: 12,
              details: 'Agricultural crops and natural resources, national budget, GDP, remittance, banking and financial institutions, export sectors, and national mega projects.'
            },
            {
              id: 'bcs-pre-bd-3',
              title: 'Constitution, Government Structure & Current Affairs',
              marks: 12,
              details: 'Constitutional articles and amendments, fundamental rights, National Parliament (Jatiya Sangsad), Prime Minister and President, Judiciary, and Election Commission.'
            }
          ]
        },
        {
          id: 'bcs-pre-international',
          name: 'International Affairs',
          totalMarks: 20,
          topics: [
            {
              id: 'bcs-pre-int-1',
              title: 'Global History, Geopolitics & Regional Systems',
              marks: 4,
              details: 'WWI & WWII, Cold War dynamics, superpower rivalries, geographic boundaries, chokepoints, canals and straits.'
            },
            {
              id: 'bcs-pre-int-2',
              title: 'International Security & Interstate Conflicts',
              marks: 4,
              details: 'Middle East conflicts, Russia-Ukraine war, South China Sea, nuclear treaties, and UN Peacekeeping missions.'
            },
            {
              id: 'bcs-pre-int-3',
              title: 'Environmental Diplomacy & Global Economy',
              marks: 10,
              details: 'COP climate summits, Kyoto Protocol and Paris Agreement, WTO policies, international trade treaties, and economic sanctions.'
            },
            {
              id: 'bcs-pre-int-4',
              title: 'International Institutions & Alliances',
              marks: 2,
              details: 'United Nations (UN), World Bank, IMF, SAARC, BIMSTEC, ASEAN, BRICS, and NATO.'
            }
          ]
        },
        {
          id: 'bcs-pre-geography',
          name: 'Geography, Environment & Disaster Management',
          totalMarks: 10,
          topics: [
            {
              id: 'bcs-pre-geo-1',
              title: 'Bangladesh & Global Physical Geography and Climate',
              marks: 4,
              details: 'Bangladesh topography, river systems, hills and coastal islands, atmospheric layers, plate tectonics, and seasonal weather patterns.'
            },
            {
              id: 'bcs-pre-geo-2',
              title: 'Environmental Degradation & Disaster Management',
              marks: 6,
              details: 'Greenhouse gas emissions, riverbank erosion, tropical cyclones, seismic vulnerability, and national disaster response frameworks.'
            }
          ]
        },
        {
          id: 'bcs-pre-science',
          name: 'General Science',
          totalMarks: 15,
          topics: [
            {
              id: 'bcs-pre-sci-1',
              title: 'Physical Science',
              marks: 5,
              details: 'Force and motion, gravitation, light, sound, electricity, magnetism, and atomic structure.'
            },
            {
              id: 'bcs-pre-sci-2',
              title: 'Biological Science',
              marks: 5,
              details: 'Plant and animal cell biology, circulatory system, nutrition, vitamins, infectious diseases, and immunization.'
            },
            {
              id: 'bcs-pre-sci-3',
              title: 'Modern Science & Biotechnology',
              marks: 5,
              details: 'Cosmology, Big Bang theory, genetic engineering, cloning, antibiotics, and radioactivity.'
            }
          ]
        },
        {
          id: 'bcs-pre-ict',
          name: 'Computer & Information Technology',
          totalMarks: 15,
          topics: [
            {
              id: 'bcs-pre-ict-1',
              title: 'Computer Hardware & Operating Systems',
              marks: 10,
              details: 'CPU architecture, RAM/ROM, secondary storage, binary and hexadecimal numbering, logic gates, Windows, and Linux.'
            },
            {
              id: 'bcs-pre-ict-2',
              title: 'Networks, Internet & Cybersecurity',
              marks: 5,
              details: 'OSI 7-layer model, IP addressing, cloud computing, malware variants, firewalls, e-commerce, and digital platforms.'
            }
          ]
        },
        {
          id: 'bcs-pre-math',
          name: 'Mathematical Reasoning',
          totalMarks: 15,
          topics: [
            {
              id: 'bcs-pre-m-1',
              title: 'Arithmetic (Numbers, LCM/HCF, Percentage, Profit & Loss)',
              marks: 3,
              details: 'Real numbers, fractions, unitary method, work and time problems, simple interest, LCM and HCF.'
            },
            {
              id: 'bcs-pre-m-2',
              title: 'Algebra (Equations, Indices, Logarithms, Series)',
              marks: 6,
              details: 'Algebraic identities, properties of indices and logs, arithmetic & geometric progressions, inequalities, and set theory.'
            },
            {
              id: 'bcs-pre-m-3',
              title: 'Geometry & Trigonometry',
              marks: 3,
              details: 'Lines, angles, triangles, quadrilaterals, circles, Pythagorean theorem, and standard trigonometric ratios.'
            },
            {
              id: 'bcs-pre-m-4',
              title: 'Permutation, Combination & Probability',
              marks: 3,
              details: 'Applications of nPr and nCr formulas, coin toss, dice roll, and random sampling probability.'
            }
          ]
        },
        {
          id: 'bcs-pre-mental',
          name: 'Mental Ability',
          totalMarks: 15,
          topics: [
            {
              id: 'bcs-pre-men-1',
              title: 'Verbal Reasoning & Vocabulary Logic',
              marks: 3,
              details: 'Word meanings, antonym relationships, spelling accuracy, analogies, and semantic deduction.'
            },
            {
              id: 'bcs-pre-men-2',
              title: 'Numerical Ability & Sequence Patterns',
              marks: 3,
              details: 'Number series completion, missing digit puzzles, and mathematical pattern analysis.'
            },
            {
              id: 'bcs-pre-men-3',
              title: 'Spatial Reasoning & Mirror Reflections',
              marks: 3,
              details: 'Mirror images, water reflections, paper folds, and spatial rotation problems.'
            },
            {
              id: 'bcs-pre-men-4',
              title: 'Coding-Decoding & Direction Sense',
              marks: 3,
              details: 'Alphabet substitution codes, family blood relations, and cardinal direction navigation.'
            },
            {
              id: 'bcs-pre-men-5',
              title: 'Mechanical Reasoning & Problem Solving',
              marks: 3,
              details: 'Clock hand angular relationships, calendar day calculations, and mechanical lever balance.'
            }
          ]
        },
        {
          id: 'bcs-pre-ethics',
          name: 'Ethics, Values & Good Governance',
          totalMarks: 10,
          topics: [
            {
              id: 'bcs-pre-eth-1',
              title: 'Governance Concepts & Institutional Integrity',
              marks: 5,
              details: 'Accountability, administrative transparency, rule of law, citizen participation, and e-governance implementation.'
            },
            {
              id: 'bcs-pre-eth-2',
              title: 'Values, Anti-Corruption & Public Service Ethics',
              marks: 5,
              details: 'Civic moral standards, honesty, civil servant code of conduct, and institutional anti-corruption mechanisms.'
            }
          ]
        }
      ]
    },
    written: {
      totalMarks: 900,
      duration: '3 to 4 Hours per Subject',
      format: 'Descriptive & Problem-Solving Examination',
      instructions: 'Compulsory written examination carrying 900 marks across 6 subjects for General Cadre aspirants.',
      subjects: [
        {
          id: 'bcs-wri-bangla',
          name: 'Bengali 1st & 2nd Paper',
          totalMarks: 200,
          topics: [
            {
              id: 'bcs-wri-bn-1',
              title: 'Bengali Literature & Grammar (1st Paper)',
              marks: 50,
              details: 'In-depth questions on ancient and medieval periods, and analytical critique of modern novels, plays, and poetry.'
            },
            {
              id: 'bcs-wri-bn-2',
              title: 'Idea Amplification & Summary Writing (1st Paper)',
              marks: 40,
              details: 'Substantive expansion of philosophical thought and concise précis writing from prose passages.'
            },
            {
              id: 'bcs-wri-bn-3',
              title: 'Bengali Essay Composition (2nd Paper)',
              marks: 50,
              details: 'Structured and data-backed essays on national heritage, liberation war history, digital infrastructure, and macroeconomic outlook.'
            },
            {
              id: 'bcs-wri-bn-4',
              title: 'Translation (English to Bengali)',
              marks: 25,
              details: 'Accurate and literary Bengali translation preserving nuance and semantic tone of English passages.'
            },
            {
              id: 'bcs-wri-bn-5',
              title: 'Administrative Correspondence & Official Drafts',
              marks: 35,
              details: 'Drafting bureaucratic letters, memorandums, investigation reports, and editorials for national dailies.'
            }
          ]
        },
        {
          id: 'bcs-wri-english',
          name: 'English',
          totalMarks: 200,
          topics: [
            {
              id: 'bcs-wri-en-1',
              title: 'Reading Comprehension & Critical Analysis',
              marks: 50,
              details: 'Answering comprehensive questions, vocabulary explanation, and stylistic breakdown.'
            },
            {
              id: 'bcs-wri-en-2',
              title: 'Summary & Précis Writing',
              marks: 30,
              details: 'Summarizing long academic or journalistic passages accurately within word limit.'
            },
            {
              id: 'bcs-wri-en-3',
              title: 'English Essay Writing',
              marks: 50,
              details: 'Structured essay on macroeconomic challenges, global geopolitics, or sustainable development.'
            },
            {
              id: 'bcs-wri-en-4',
              title: 'Formal Letter / Editorial',
              marks: 20,
              details: 'Writing professional letters, memorandum, or editorial addressing societal concerns.'
            },
            {
              id: 'bcs-wri-en-5',
              title: 'Translation (Bengali to English)',
              marks: 50,
              details: 'Rich literary and journalistic translation from standard Bengali into flawless English.'
            }
          ]
        },
        {
          id: 'bcs-wri-bangladesh',
          name: 'Bangladesh Affairs',
          totalMarks: 200,
          topics: [
            {
              id: 'bcs-wri-bd-1',
              title: 'Constitution, Legislature & State Governance',
              marks: 50,
              details: 'Constitutional evolution, fundamental rights enforcement, electoral governance, and administrative oversight.'
            },
            {
              id: 'bcs-wri-bd-2',
              title: 'Macroeconomics & National Development Planning',
              marks: 50,
              details: 'Fiscal deficits, tax revenue mobilization, remittance flows, inflation mitigation, and the 8th Five-Year Plan.'
            },
            {
              id: 'bcs-wri-bd-3',
              title: 'National History, Liberation War & Social Indicators',
              marks: 50,
              details: 'Evolution of Bengali nationalism, diplomatic roles of global powers in 1971, and socioeconomic progress indicators.'
            },
            {
              id: 'bcs-wri-bd-4',
              title: 'Foreign Policy, International Trade & Mega Projects',
              marks: 50,
              details: 'Bilateral engagements (India, China, USA), Blue Economy strategy, and developmental impacts of Padma Bridge, Metro Rail, and Rooppur.'
            }
          ]
        },
        {
          id: 'bcs-wri-international',
          name: 'International Affairs',
          totalMarks: 100,
          topics: [
            {
              id: 'bcs-wri-int-1',
              title: 'Global Politics, Security & Geostrategic Balance',
              marks: 40,
              details: 'Indo-Pacific strategy, QUAD, NATO expansion dynamics, and regional flashpoints.'
            },
            {
              id: 'bcs-wri-int-2',
              title: 'International Political Economy & Global Trade',
              marks: 30,
              details: 'Reserve currency shifts, WTO multilateral trade frameworks, tariff barriers, and IMF debt restructuring.'
            },
            {
              id: 'bcs-wri-int-3',
              title: 'Global Challenges, Climate Change & Multilateralism',
              marks: 30,
              details: 'Cross-border refugee crises, cyber warfare conventions, carbon neutrality goals, and Loss & Damage funds.'
            }
          ]
        },
        {
          id: 'bcs-wri-math',
          name: 'Mathematical Reasoning & Mental Ability',
          totalMarks: 100,
          topics: [
            {
              id: 'bcs-wri-m-1',
              title: 'Mathematical Reasoning (Written Calculations)',
              marks: 50,
              details: 'Step-by-step solutions for Arithmetic (pipes, cisterns, time, distance), Algebra (factorization, sequences, inequalities), and Geometry theorems.'
            },
            {
              id: 'bcs-wri-m-2',
              title: 'Mental Ability (Written Examination)',
              marks: 50,
              details: 'Analytical problem-solving, diagrammatic deductions, algorithmic puzzles, and logical decision matrices.'
            }
          ]
        },
        {
          id: 'bcs-wri-science',
          name: 'General Science & Technology',
          totalMarks: 100,
          topics: [
            {
              id: 'bcs-wri-sci-1',
              title: 'Physical Science & Applied Chemistry',
              marks: 40,
              details: 'Electricity, electronic circuits, radioactivity, acids and bases, industrial polymers, and chemical reaction dynamics.'
            },
            {
              id: 'bcs-wri-sci-2',
              title: 'Biological Science & Human Nutrition',
              marks: 30,
              details: 'Human physiological systems, molecular genetics, immune response, and balanced nutritional biochemistry.'
            },
            {
              id: 'bcs-wri-sci-3',
              title: 'Computer & ICT Applications',
              marks: 30,
              details: 'Computer systems architecture, relational databases (DBMS), networking protocols, and cybersecurity regulations.'
            }
          ]
        }
      ]
    }
  },
  {
    id: 'bank-officer',
    title: 'Combined 10 Banks Officer & Senior Officer',
    shortCode: 'Bank',
    organization: 'Bankers Selection Committee Secretariat (BSCS - Bangladesh Bank)',
    notes: 'Recruitment syllabus and marks distribution for Officers and Senior Officers in Bangladesh Bank, Sonali, Janata, Agrani, Rupali, and other state-owned banks.',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    preliminary: {
      totalMarks: 100,
      duration: '1 Hour',
      format: 'MCQ (0.25 negative marking per incorrect answer)',
      instructions: '100 questions, each carrying 1 mark. Negative marking: 0.25 per wrong answer.',
      subjects: [
        {
          id: 'bank-pre-bn',
          name: 'Bengali Language & Literature',
          totalMarks: 20,
          topics: [
            {
              id: 'bank-pre-bn-1',
              title: 'Bengali Grammar & Banking Terminologies',
              marks: 10,
              details: 'Banking glossary, spelling accuracy, antonyms, one-word substitutions, idioms and phrases.'
            },
            {
              id: 'bank-pre-bn-2',
              title: 'Bengali Literature & Eminent Writers',
              marks: 10,
              details: 'Rabindranath, Nazrul, medieval classics, and major contemporary literary contributions.'
            }
          ]
        },
        {
          id: 'bank-pre-en',
          name: 'English Language',
          totalMarks: 20,
          topics: [
            {
              id: 'bank-pre-en-1',
              title: 'Vocabulary, Synonyms, Antonyms & Analogy',
              marks: 10,
              details: 'Word Smart high-frequency words, contextual synonyms, antonyms and word relationship analogies.'
            },
            {
              id: 'bank-pre-en-2',
              title: 'Sentence Completion & Grammar Rules',
              marks: 10,
              details: 'Fill in the blanks with appropriate prepositions, phrase connectors, and error detection.'
            }
          ]
        },
        {
          id: 'bank-pre-math',
          name: 'Mathematics & Analytical Ability',
          totalMarks: 30,
          topics: [
            {
              id: 'bank-pre-m-1',
              title: 'Arithmetic (Percentage, Profit & Loss, Ratio, Time & Work)',
              marks: 15,
              details: 'Commercial math, pipes and cisterns, boats and streams, compound interest.'
            },
            {
              id: 'bank-pre-m-2',
              title: 'Algebra, Geometry & Series',
              marks: 10,
              details: 'Equations, inequalities, quadratic equations, triangles, circles and number series.'
            },
            {
              id: 'bank-pre-m-3',
              title: 'Analytical Puzzles & Critical Reasoning',
              marks: 5,
              details: 'Data sufficiency, logic seating arrangement, and analytical deduction.'
            }
          ]
        },
        {
          id: 'bank-pre-gk',
          name: 'General Knowledge & Banking Affairs',
          totalMarks: 15,
          topics: [
            {
              id: 'bank-pre-gk-1',
              title: 'Bangladesh & Central Banking Affairs',
              marks: 8,
              details: 'Bangladesh Bank policies, foreign exchange reserves, currency, commercial banks, budget.'
            },
            {
              id: 'bank-pre-gk-2',
              title: 'International Economy & Global Events',
              marks: 7,
              details: 'World Bank, IMF, ADB, global trade routes, currencies, central banks of major countries.'
            }
          ]
        },
        {
          id: 'bank-pre-ict',
          name: 'Basic Computer & Information Technology',
          totalMarks: 15,
          topics: [
            {
              id: 'bank-pre-ict-1',
              title: 'Computer Fundamentals, Memory & OS',
              marks: 8,
              details: 'RAM/ROM, cache, operating system, MS Word, Excel formulas, keyboard shortcuts.'
            },
            {
              id: 'bank-pre-ict-2',
              title: 'Banking Tech, Networking & Cyber Security',
              marks: 7,
              details: 'SWIFT, RTGS, EFTN, Core Banking Solution (CBS), ATM, POS, Phishing and Encryption.'
            }
          ]
        }
      ]
    },
    written: {
      totalMarks: 200,
      duration: '2 Hours',
      format: 'Written Descriptive & Analytical Examination',
      instructions: 'Written exam typically includes focus writing, translation, written math, and financial short notes.',
      subjects: [
        {
          id: 'bank-wri-en-focus',
          name: 'English Focus Writing & Essay',
          totalMarks: 50,
          topics: [
            {
              id: 'bank-wri-ef-1',
              title: 'Focus Writing on Economic / Financial Issue',
              marks: 35,
              details: 'In-depth essay on inflation, NPL crisis, digital banking, smart economy, or monetary policy.'
            },
            {
              id: 'bank-wri-ef-2',
              title: 'Business Letter / Memo / Argumentative Note',
              marks: 15,
              details: 'Drafting formal complaints, branch inspection report, or request letter to regulator.'
            }
          ]
        },
        {
          id: 'bank-wri-bn-focus',
          name: 'Bengali Focus Writing & Summary',
          totalMarks: 40,
          topics: [
            {
              id: 'bank-wri-bf-1',
              title: 'Bengali Focus Writing (Contemporary Economic Affairs)',
              marks: 25,
              details: 'Articles on banking sector reforms, SME financing, smart governance, and national revenue strategy.'
            },
            {
              id: 'bank-wri-bf-2',
              title: 'Bengali Summary & Idea Expansion',
              marks: 15,
              details: 'Core essence extraction from socioeconomic articles and moral precept amplification.'
            }
          ]
        },
        {
          id: 'bank-wri-trans',
          name: 'Translation (English & Bengali)',
          totalMarks: 50,
          topics: [
            {
              id: 'bank-wri-tr-1',
              title: 'English to Bengali Translation',
              marks: 25,
              details: 'Financial editorial translation from The Economist / Financial Times into fluent Bengali.'
            },
            {
              id: 'bank-wri-tr-2',
              title: 'Bengali to English Translation',
              marks: 25,
              details: 'Complex Bengali socioeconomic passage translated into structured English.'
            }
          ]
        },
        {
          id: 'bank-wri-math',
          name: 'Written Mathematics Problem Solving',
          totalMarks: 50,
          topics: [
            {
              id: 'bank-wri-m-1',
              title: 'Arithmetic Word Problems (5 Questions × 10 Marks)',
              marks: 50,
              details: 'Full step-by-step written calculations for Profit-Loss, Mixture & Allegation, Speed-Distance, Time-Work and Investment.'
            }
          ]
        },
        {
          id: 'bank-wri-short-notes',
          name: 'Banking Terminologies & Short Notes',
          totalMarks: 10,
          topics: [
            {
              id: 'bank-wri-sn-1',
              title: 'Banking Terms Explanations (2 Questions × 5 Marks)',
              marks: 10,
              details: 'CRR, SLR, Repo & Reverse Repo, Non-Performing Loans (NPL), Letter of Credit (LC), Mobile Financial Services (MFS).'
            }
          ]
        }
      ]
    }
  },
  {
    id: 'primary-teacher',
    title: 'Primary Assistant Teacher Recruitment Examination',
    shortCode: 'Primary',
    organization: 'Directorate of Primary Education (DPE)',
    notes: 'Syllabus and marks breakdown for Preliminary written MCQ and Viva-Voce for Government Primary School Assistant Teachers.',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    preliminary: {
      totalMarks: 75,
      duration: '1 Hour',
      format: 'MCQ (75 Questions)',
      instructions: '1 mark for each correct answer, 0.25 negative marks deducted for each wrong answer.',
      subjects: [
        {
          id: 'pri-pre-bn',
          name: 'Bengali Language & Literature',
          totalMarks: 20,
          topics: [
            {
              id: 'pri-pre-bn-1',
              title: 'Bengali Grammar (Letters, Sandhi, Samas, Case, Spelling)',
              marks: 15,
              details: 'Phonetics, Sandhi, Samas, Case & Inflection, correct spelling, and one-word substitutions.'
            },
            {
              id: 'pri-pre-bn-2',
              title: 'Bengali Literature (Notable Authors & Quotes)',
              marks: 5,
              details: 'Children literature and famous quotes of Rabindranath, Kazi Nazrul Islam, Jasimuddin, and Sufia Kamal.'
            }
          ]
        },
        {
          id: 'pri-pre-en',
          name: 'English Language',
          totalMarks: 20,
          topics: [
            {
              id: 'pri-pre-en-1',
              title: 'Grammar (Parts of Speech, Tense, Prepositions)',
              marks: 12,
              details: 'Noun, Pronoun, Adjective, Appropriate Preposition, Right Form of Verbs, Subject-Verb Agreement.'
            },
            {
              id: 'pri-pre-en-2',
              title: 'Vocabulary, Idioms & Spelling',
              marks: 8,
              details: 'Synonyms, Antonyms, Correct Spelling, Common Idioms and Phrases.'
            }
          ]
        },
        {
          id: 'pri-pre-math',
          name: 'Mathematics',
          totalMarks: 20,
          topics: [
            {
              id: 'pri-pre-m-1',
              title: 'Arithmetic (Unitary Method, Percentage, Interest, Fractions)',
              marks: 10,
              details: 'Prime numbers, LCM & HCF, unitary method, percentage, profit-loss, and simple interest.'
            },
            {
              id: 'pri-pre-m-2',
              title: 'Algebra & Geometry',
              marks: 10,
              details: 'Algebraic formulas and evaluation, triangles, quadrilaterals, circle perimeter and area.'
            }
          ]
        },
        {
          id: 'pri-pre-gk',
          name: 'General Knowledge, Science & ICT',
          totalMarks: 15,
          topics: [
            {
              id: 'pri-pre-gk-1',
              title: 'Bangladesh Liberation War, Constitution & National Affairs',
              marks: 8,
              details: 'Bangabandhu, 7 Bir Sreshtho, National Days, geographic features, and primary education initiatives.'
            },
            {
              id: 'pri-pre-gk-2',
              title: 'International Affairs, General Science & Computer Basics',
              marks: 7,
              details: 'International borders, capitals, human nutrition and health, basic computer operations.'
            }
          ]
        }
      ]
    },
    written: {
      totalMarks: 25,
      duration: '10-15 Minutes',
      format: 'Oral Examination / Viva-Voce',
      instructions: 'Candidates who pass the written MCQ exam are invited for a 25-mark viva-voce examination.',
      subjects: [
        {
          id: 'pri-wri-viva',
          name: 'Oral Interview & Academic Evaluation',
          totalMarks: 25,
          topics: [
            {
              id: 'pri-wri-v-1',
              title: 'Academic Certificates & Performance Evaluation',
              marks: 5,
              details: 'Assessment of grades and academic records from SSC, HSC, and Bachelor levels.'
            },
            {
              id: 'pri-wri-v-2',
              title: 'Personality, General Awareness & Quick Thinking',
              marks: 10,
              details: 'Home district history, liberation war facts, national achievements, aptitude for teaching, and confidence.'
            },
            {
              id: 'pri-wri-v-3',
              title: 'Reading Fluency & Clear Pronunciation (Bengali & English)',
              marks: 10,
              details: 'Accurate reading of English and Bengali texts, clear pronunciation, and basic math solving technique.'
            }
          ]
        }
      ]
    }
  }
];
