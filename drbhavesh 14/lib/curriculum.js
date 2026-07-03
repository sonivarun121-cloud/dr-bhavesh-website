'use strict';
/* Seed curriculum for the built-in course platform (/learn).
   Buyers of a course get access to these modules + lessons.
   The admin can fully edit this later from the Curriculum editor. */
module.exports = {
  'reversal-method': [
    { title: 'Foundations of Reversal', lessons: [
      { id: 'rm-1-1', title: 'Welcome to the Reversal Method', type: 'video', duration: '4 min', videoUrl: '', body: "Welcome. Over the next twelve weeks you will not be 'managing' diabetes \u2014 you will be reversing the process that created it.\n\nThis programme is built on one idea: type 2 diabetes is, for most people, a reversible state of metabolic overload. Remove the overload, and the body begins to heal.\n\n## What to expect\n- A clear, week-by-week protocol\n- Simple daily actions, not willpower marathons\n- Lab markers we track together so progress is visible\n\nStart here, then move through the lessons in order." },
      { id: 'rm-1-2', title: 'Understanding insulin resistance', type: 'text', duration: '8 min', videoUrl: '', body: "Insulin is the hormone that lets sugar move from your blood into your cells. In type 2 diabetes, the cells stop listening \u2014 this is insulin resistance.\n\nThe body responds by making more and more insulin, which drives fat storage, hunger and inflammation. Blood sugar rises because the system is overwhelmed, not because your body is broken.\n\n## The good news\nResistance responds quickly to the right inputs: food, movement, sleep and stress. You will change all four \u2014 gently, in sequence." },
      { id: 'rm-1-3', title: 'Your starting metrics', type: 'text', duration: '6 min', videoUrl: '', body: "Before we change anything, we measure. Knowing your numbers turns this from hope into evidence.\n\n## Track these\n- Fasting blood glucose\n- HbA1c (your 3-month average)\n- Waist circumference\n- Current medications and doses\n\nWrite them down today. We will compare them at weeks 4, 8 and 12 \u2014 and you will see them move." }
    ]},
    { title: 'The 12-Week Protocol', lessons: [
      { id: 'rm-2-1', title: 'Phase 1 \u00b7 Stabilise (Weeks 1\u20134)', type: 'text', duration: '10 min', videoUrl: '', body: "The first phase calms the system. We remove the biggest glucose spikes and steady your energy.\n\n## This phase\n- Cut liquid sugar and refined carbs first\n- Anchor three balanced meals, no grazing\n- A 10-minute walk after your largest meal\n\nDo not aim for perfection. Aim for consistency \u2014 four steady weeks change the trajectory." },
      { id: 'rm-2-2', title: 'Phase 2 \u00b7 Restore (Weeks 5\u20138)', type: 'text', duration: '10 min', videoUrl: '', body: "With glucose steadier, we restore insulin sensitivity. This is where most reversals accelerate.\n\n## This phase\n- Add resistance movement twice a week\n- Extend your overnight fast gently\n- Prioritise protein and fibre at every meal\n\nExpect lower fasting numbers and, often, the first medication review with your doctor." },
      { id: 'rm-2-3', title: 'Phase 3 \u00b7 Reverse (Weeks 9\u201312)', type: 'text', duration: '9 min', videoUrl: '', body: "In the final phase we consolidate. The goal is normal glucose on the least possible medication \u2014 and habits that hold.\n\n## This phase\n- Fine-tune meals to your own glucose responses\n- Build a movement routine you genuinely enjoy\n- Plan for social events and travel without losing ground" }
    ]},
    { title: 'Sustaining Freedom', lessons: [
      { id: 'rm-3-1', title: 'Reading your labs with confidence', type: 'text', duration: '7 min', videoUrl: '', body: "You should never feel lost in your own results. This lesson decodes the report.\n\n## What each marker tells you\n- HbA1c: your long-term average \u2014 the headline number\n- Fasting glucose: how your morning baseline is trending\n- Triglycerides & HDL: a window into insulin sensitivity" },
      { id: 'rm-3-2', title: 'When and how medication changes', type: 'text', duration: '6 min', videoUrl: '', body: "As reversal progresses, medication often needs to come down \u2014 but only with your prescribing doctor.\n\nNever stop medication on your own. This lesson shows you how to recognise the signs that a review is due, and how to have that conversation." },
      { id: 'rm-3-3', title: 'Lifelong maintenance', type: 'text', duration: '5 min', videoUrl: '', body: "Reversal is not a diet you finish. It is a new normal that feels lighter than the old one.\n\n## Your maintenance rhythm\n- A simple weekly check-in with yourself\n- Quarterly labs for the first year\n- A plan for the inevitable off-weeks \u2014 so they stay weeks, not months" }
    ]}
  ],
  'clinicians': [
    { title: 'Clinical Framework', lessons: [
      { id: 'cl-1-1', title: 'The evidence base for reversal', type: 'text', duration: '12 min', videoUrl: '', body: "A grounding in the trials and mechanisms behind metabolic reversal, from caloric restriction studies to continuous glucose data.\n\n## Covered\n- Twin-cycle hypothesis\n- Remission vs reversal: defining terms for patients\n- Reading the literature critically" },
      { id: 'cl-1-2', title: 'Patient selection & safety', type: 'text', duration: '10 min', videoUrl: '', body: "Not every patient is a day-one candidate. Learn to screen for safety and set realistic expectations.\n\n## Red flags & cautions\n- Type 1 vs type 2 differentiation\n- Patients on insulin or sulfonylureas\n- Renal, hepatic and pregnancy considerations" }
    ]},
    { title: 'Protocol in Practice', lessons: [
      { id: 'cl-2-1', title: 'Building the reversal plan', type: 'text', duration: '14 min', videoUrl: '', body: "A repeatable clinical workflow: assessment, staged intervention, and structured follow-up that fits a real practice." },
      { id: 'cl-2-2', title: 'Deprescribing alongside reversal', type: 'text', duration: '11 min', videoUrl: '', body: "How to anticipate and manage falling glucose as lifestyle takes hold \u2014 adjusting medication proactively to prevent hypoglycaemia." }
    ]},
    { title: 'Certification', lessons: [
      { id: 'cl-3-1', title: 'Case studies', type: 'text', duration: '15 min', videoUrl: '', body: "Three annotated patient journeys \u2014 a straightforward reversal, a complex multi-morbidity case, and a relapse managed back to remission." },
      { id: 'cl-3-2', title: 'Assessment & certification', type: 'text', duration: '20 min', videoUrl: '', body: "Complete the assessment to earn your certificate in evidence-based metabolic medicine. Review each module before you begin." }
    ]}
  ],
  'eating-metabolism': [
    { title: 'The Metabolic Plate', lessons: [
      { id: 'em-1-1', title: 'Welcome \u2014 food is not the enemy', type: 'video', duration: '3 min', videoUrl: '', body: "This is not a course about eating less. It is about eating in a way that heals insulin resistance \u2014 and still tastes like real life." },
      { id: 'em-1-2', title: 'Carbohydrates, honestly', type: 'text', duration: '9 min', videoUrl: '', body: "Carbs are not banned \u2014 but type and timing matter enormously.\n\n## Principles\n- Whole over refined, always\n- Pair carbs with protein, fat and fibre\n- Liquid sugar is the first thing to go" },
      { id: 'em-1-3', title: 'Protein and fats that heal', type: 'text', duration: '8 min', videoUrl: '', body: "Protein steadies appetite and protects muscle; the right fats reduce inflammation. This lesson builds your default shopping list." }
    ]},
    { title: 'Building Meals', lessons: [
      { id: 'em-2-1', title: 'The 4-week meal template', type: 'text', duration: '10 min', videoUrl: '', body: "A flexible framework \u2014 not a rigid plan. Mix and match within each meal type to build weeks you can actually sustain." },
      { id: 'em-2-2', title: 'Eating out & travel', type: 'text', duration: '6 min', videoUrl: '', body: "Restaurants, weddings, long flights \u2014 strategies to stay on track without becoming the person who cannot eat anything." }
    ]}
  ],
  'sleep-stress-sugar': [
    { title: 'Sleep', lessons: [
      { id: 'ss-1-1', title: 'Why sleep moves your sugar', type: 'text', duration: '7 min', videoUrl: '', body: "A single poor night can raise next-day glucose measurably. Sleep is a metabolic intervention, not a luxury." },
      { id: 'ss-1-2', title: 'Your sleep reset', type: 'text', duration: '8 min', videoUrl: '', body: "A practical protocol for deeper, more regular sleep.\n\n## The reset\n- Fixed wake time, every day\n- Morning light within 30 minutes\n- A wind-down routine that signals the body to power down" }
    ]},
    { title: 'Stress', lessons: [
      { id: 'ss-2-1', title: 'Cortisol and glucose', type: 'text', duration: '6 min', videoUrl: '', body: "Chronic stress keeps glucose elevated through cortisol. Understanding the link is the first step to interrupting it." },
      { id: 'ss-2-2', title: 'Daily down-regulation', type: 'text', duration: '7 min', videoUrl: '', body: "Short, repeatable practices \u2014 breathwork, walking, boundaries \u2014 that lower the stress load your metabolism carries." }
    ]}
  ],
  'movement-medicine': [
    { title: 'Principles', lessons: [
      { id: 'mm-1-1', title: 'Welcome \u2014 movement as medicine', type: 'video', duration: '3 min', videoUrl: '', body: "You do not need a gym or hours a day. You need the right movement, at the right time, done consistently." },
      { id: 'mm-1-2', title: 'Insulin sensitivity & muscle', type: 'text', duration: '8 min', videoUrl: '', body: "Muscle is your largest glucose sink. Building and using it is one of the most powerful levers for reversal." }
    ]},
    { title: 'Programs', lessons: [
      { id: 'mm-2-1', title: 'The 20-minute routine', type: 'text', duration: '10 min', videoUrl: '', body: "A complete, equipment-light strength routine for every body and ability \u2014 scalable from chair-based to advanced." },
      { id: 'mm-2-2', title: 'Walking after meals', type: 'text', duration: '5 min', videoUrl: '', body: "The humblest, most effective habit in this entire programme. Ten minutes after your largest meal blunts the glucose spike dramatically." }
    ]}
  ],
  'deprescribing': [
    { title: 'Principles', lessons: [
      { id: 'dp-1-1', title: 'Why and when to taper', type: 'text', duration: '11 min', videoUrl: '', body: "As metabolic health improves, continuing full medication can cause harm. This lesson frames the clinical rationale for proactive deprescribing." },
      { id: 'dp-1-2', title: 'Risk monitoring', type: 'text', duration: '9 min', videoUrl: '', body: "Structured monitoring \u2014 glucose logs, symptom checks and review cadence \u2014 that makes tapering safe." }
    ]},
    { title: 'Protocols', lessons: [
      { id: 'dp-2-1', title: 'Metformin and beyond', type: 'text', duration: '12 min', videoUrl: '', body: "Agent-by-agent guidance on sequencing reductions as reversal progresses." },
      { id: 'dp-2-2', title: 'Insulin tapering', type: 'text', duration: '13 min', videoUrl: '', body: "The most safety-critical taper. A careful, stepwise approach to reducing insulin while protecting against both hypo- and hyperglycaemia." }
    ]}
  ]
};
