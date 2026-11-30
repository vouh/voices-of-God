/**
 * The programme exactly as written in the PDFs:
 *  - VOICES_OF_GOD_Four_Week_Spiritual_Growth_Plan.pdf          (Category 1)
 *  - VOICES_OF_GOD_Category_2_Four_Week_Ministry_Development_Plan.pdf (Category 2)
 * Week 5 (wrap-up, Mon 28 – Wed 30 Dec) is our addition.
 *
 * Single source of truth for prisma/seed.ts and prisma/sync-plan.ts, and for the
 * focus / expectations shown on the Plan page. `aliases` are older titles already in
 * the database, so a sync renames them in place (keeping everyone's answers).
 */

export type PlanActivity = {
  title: string;
  description?: string;
  /** 1=Mon … 7=Sun; omitted = any day that week */
  day?: number;
  mins?: number;
  time?: string;
  kind: "daily" | "weekly" | "group";
  aliases?: string[];
};

export type PlanWeek = {
  week: number;
  title: string;
  focus: string;
  activities: PlanActivity[];
  expectations: string[];
};

export type PlanCategory = {
  slug: "category-1" | "category-2";
  title: string;
  description: string;
  daily: PlanActivity[];
  weeks: PlanWeek[];
  overall: string[];
  principle: string;
};

const day = (d: number, title: string, mins: number, aliases?: string[]): PlanActivity => ({
  title,
  day: d,
  mins,
  time: "18:00",
  kind: "weekly",
  aliases,
});

/** Online group session on a fixed weekday (1=Mon … 7=Sun). Admin can retarget via Meetings. */
const group = (
  dayNum: number,
  title: string,
  description: string,
  aliases?: string[]
): PlanActivity => ({
  title,
  description,
  day: dayNum,
  mins: 30,
  time: "21:00",
  kind: "group",
  aliases,
});

const todo = (title: string, aliases?: string[]): PlanActivity => ({ title, time: "10:00", kind: "weekly", aliases });

export const CATEGORY_1: PlanCategory = {
  slug: "category-1",
  title: "Category 1 · Personal Spiritual Growth",
  description:
    "Build a genuine relationship with God through simple, consistent daily habits — about 12 minutes a day, plus one short activity and two group sessions each week.",
  daily: [
    { title: "Morning prayer", description: "Thank God and commit your day to Him.", mins: 1, time: "06:30", kind: "daily" },
    { title: "Bible reading", description: "Read at least one Bible passage or a few verses.", mins: 5, time: "07:00", kind: "daily" },
    { title: "Worship", description: "Listen to at least one gospel or worship song.", mins: 3, time: "12:00", kind: "daily" },
    {
      title: "Evening prayer",
      description: "Thank God for the day, pray about your needs and challenges, and commit tomorrow to Him.",
      mins: 3,
      time: "20:00",
      kind: "daily",
    },
  ],
  weeks: [
    {
      week: 1,
      title: "Building a Relationship with God",
      focus: "Knowing God, developing a prayer life and becoming comfortable with His Word.",
      activities: [
        day(1, "Read a Bible passage about knowing God", 5),
        day(2, "Listen to a short Christian teaching or sermon", 10),
        day(3, "Practise personal prayer and gratitude", 5),
        day(4, "Learn and memorise one Bible verse", 5),
        day(5, "Listen to worship music and reflect on its message", 5, ["Listen to worship music and reflect"]),
        day(6, "Read about a biblical character and their faith", 10),
        day(7, "Reflect on the week's spiritual lessons", 5),
        group(
          5,
          "Group session 1 · Bible Learning",
          "Knowing God, building a personal relationship with Him and understanding His Word. Online · Friday.",
          ["Group · Bible Learning: Knowing God"]
        ),
        group(
          6,
          "Group session 2 · Christian Conversations",
          "Sharing personal experiences, discussing faith and encouraging one another. Online · Saturday.",
          ["Group · Christian Conversations: Sharing faith"]
        ),
      ],
      expectations: [
        "Develop a simple habit of prayer and Bible reading.",
        "Understand the importance of a personal relationship with God.",
        "Become more comfortable discussing personal faith.",
      ],
    },
    {
      week: 2,
      title: "Understanding and Strengthening Our Faith",
      focus: "Understanding Scripture, Christian teachings and our identity as believers.",
      activities: [
        day(1, "Study a teaching of Jesus from the Bible", 5),
        day(2, "Watch a short Christian teaching", 10),
        day(3, "Study a woman or man in the Bible", 10),
        day(4, "Learn about faith, salvation or grace", 5),
        day(5, "Listen to a Christian podcast or testimony", 10),
        day(6, "Watch a short Christian documentary or movie segment", 15, ["Watch a short Christian documentary segment"]),
        day(7, "Write down one thing learned about Christianity", 5),
        group(
          5,
          "Group session 1 · Bible Learning",
          "Faith, salvation, grace, forgiveness and Christian identity. Online · Friday.",
          ["Group · Bible Learning: Faith, salvation, grace"]
        ),
        group(
          6,
          "Group session 2 · Christian Conversations",
          "Discussing questions about Christianity, sharing testimonies and learning from one another. Online · Saturday.",
          ["Group · Christian Conversations: Questions & testimonies"]
        ),
      ],
      expectations: [
        "Have a better understanding of basic Christian beliefs.",
        "Become more confident in reading and understanding Scripture.",
        "Be able to explain some personal beliefs using the Bible.",
      ],
    },
    {
      week: 3,
      title: "Growing Spiritually and Living Our Faith",
      focus: "Understanding the Holy Spirit, developing Christian character and applying God's Word.",
      activities: [
        day(1, "Read about the Holy Spirit", 5),
        day(2, "Learn about one fruit of the Spirit", 5),
        day(3, "Practise gratitude and personal reflection", 5),
        day(4, "Study a Bible verse about worship", 5),
        day(5, "Do one act of kindness or encouragement", 5),
        day(6, "Listen to a Christian testimony or teaching", 10),
        day(7, "Reflect on your behaviour and spiritual growth", 5),
        group(
          5,
          "Group session 1 · Bible Learning",
          "The Holy Spirit, spiritual gifts, worship and Christian character. Online · Friday.",
          ["Group · Bible Learning: Holy Spirit & character"]
        ),
        group(
          6,
          "Group session 2 · Christian Conversations",
          "Relationships, forgiveness, temptation, challenges young Christians face and living out Christian values. Online · Saturday.",
          ["Group · Christian Conversations: Living out values"]
        ),
      ],
      expectations: [
        "Understand the role of the Holy Spirit in Christian life.",
        "Recognise the importance of Christian character.",
        "Begin applying biblical teachings in everyday life.",
      ],
    },
    {
      week: 4,
      title: "Becoming Confident and Consistent in Our Faith",
      focus: "Building confidence, maintaining spiritual discipline and growing together as Christians.",
      activities: [
        day(1, "Read and reflect on a Bible passage independently", 5),
        day(2, "Explain a Bible verse or Christian belief in your own words", 5, [
          "Explain a Bible verse or belief in your own words",
        ]),
        day(3, "Share a personal testimony with someone", 5),
        day(4, "Participate in a short Bible quiz or challenge", 10),
        day(5, "Pray for another person", 3),
        day(6, "Watch a Christian movie, documentary or testimony", 15),
        day(7, "Review the four weeks and set personal spiritual goals", 10, [
          "Review the four weeks and set spiritual goals",
        ]),
        group(
          5,
          "Group session 1 · Bible Learning",
          "Spiritual maturity, Christian confidence, sharing your faith and handling questions about Christianity. Online · Friday.",
          ["Group · Bible Learning: Spiritual maturity & sharing faith"]
        ),
        group(
          6,
          "Group session 2 · Christian Conversations",
          "Personal testimonies, lessons learned, challenges experienced and plans for continued spiritual growth. Online · Saturday.",
          ["Group · Christian Conversations: Lessons & next steps"]
        ),
      ],
      expectations: [
        "Develop confidence in discussing and sharing Christian beliefs.",
        "Have a consistent personal prayer and Bible-reading routine.",
        "Identify personal spiritual growth goals.",
        "Understand the importance of continuing to grow beyond the four weeks.",
      ],
    },
    {
      week: 5,
      title: "Wrap-up: Looking Back, Looking Ahead",
      focus: "Celebrating what God has done over the four weeks and committing the next season to Him.",
      activities: [
        day(1, "Look back over your four weeks and thank God for one answered prayer", 10),
        day(2, "Share your testimony and encourage someone on the journey", 10),
        day(3, "Commit the new season to God — set your prayer rhythm and three spiritual goals", 10),
        group(
          3,
          "Group session · Wrap-up",
          "Celebrating growth and sharing testimonies from the journey. Online · Wednesday.",
          ["Group · Wrap-up: celebrating growth and testimonies"]
        ),
      ],
      expectations: [
        "Recognise how you have grown over the four weeks.",
        "Leave with a personal prayer rhythm and spiritual goals to continue.",
      ],
    },
  ],
  overall: [
    "A consistent personal prayer life.",
    "A regular Bible-reading habit.",
    "A better understanding of Christian teachings.",
    "Knowledge of biblical characters and Scripture.",
    "An understanding of worship and the Holy Spirit.",
    "Stronger Christian values and character.",
    "Confidence in discussing and sharing their faith.",
    "A habit of personal reflection and spiritual development.",
    "Stronger relationships and fellowship with other believers.",
  ],
  principle:
    "The mandatory daily activities build consistency, while the weekly activities introduce new ways to learn, practise and enjoy our Christian faith. Missing a day should not make anyone feel guilty — simply continue the next day.",
};

export const CATEGORY_2: PlanCategory = {
  slug: "category-2",
  title: "Category 2 · Building Voices of God",
  description:
    "Establish VOICES OF GOD as an organised, purposeful and sustainable ministry — identity, vision, leadership, structure, programmes, operations and long-term direction.",
  daily: [],
  weeks: [
    {
      week: 1,
      title: "Establishing Our Vision, Identity and Purpose",
      focus: "Defining why VOICES OF GOD exists, its vision, mission, identity and the people it intends to reach.",
      activities: [
        todo("Define the ministry's vision, mission and purpose", ["Define vision, mission and purpose"]),
        todo("Identify the problems the ministry seeks to address", ["Identify problems the ministry seeks to address"]),
        todo("Identify the target audience and their spiritual needs", ["Identify target audience and spiritual needs"]),
        todo("Establish the ministry's core values and principles", ["Establish core values and principles"]),
        todo("Develop the ministry's identity: name, logo, colours, slogan and brand message", [
          "Develop identity: name, logo, colours, slogan",
        ]),
        group(
          7,
          "Group session · Vision and identity",
          "Discuss and agree on the proposed vision, mission, purpose, target audience, core values and identity of VOICES OF GOD. Online · Sunday.",
          ["Group session · Vision and identity"]
        ),
      ],
      expectations: [
        "Proposed vision and mission statements.",
        "Clearly identified target audience.",
        "Established core values.",
        "Proposed ministry identity and branding.",
      ],
    },
    {
      week: 2,
      title: "Establishing Leadership and Organisational Structure",
      focus: "Defining how VOICES OF GOD will be led, organised and managed.",
      activities: [
        todo("Identify the founders and their responsibilities", ["Identify founders and responsibilities"]),
        todo("Establish leadership positions and their responsibilities", ["Establish leadership positions"]),
        todo("Develop the organisational structure: departments, teams and coordinators", [
          "Develop organisational structure",
        ]),
        todo("Define membership requirements and participation guidelines", [
          "Define membership and participation guidelines",
        ]),
        todo("Establish rules, policies and leadership expectations", ["Establish rules, policies and expectations"]),
        todo("Develop accountability, communication and conflict-resolution guidelines"),
        group(
          7,
          "Group session · Leadership and governance",
          "Discuss leadership responsibilities, organisational structure, membership, decision-making, accountability and ministry policies. Online · Sunday.",
          ["Group session · Leadership and structure"]
        ),
      ],
      expectations: [
        "Proposed leadership structure.",
        "Defined leadership responsibilities.",
        "Identified departments and their functions.",
        "Membership guidelines.",
        "Initial ministry rules and policies.",
      ],
    },
    {
      week: 3,
      title: "Ministry Activities, Communication and Outreach",
      focus: "Establishing ministry programmes, communication channels, public awareness and partnerships.",
      activities: [
        todo("Identify the ministry's activities: Bible studies, prayer meetings, worship sessions and fellowships", [
          "Plan activities, programmes and events",
        ]),
        todo("Develop ideas for outreach programmes, workshops and conferences"),
        todo("Establish communication channels: WhatsApp, social media and websites", [
          "Shape communication and digital presence",
        ]),
        todo("Develop Christian content ideas: devotionals, teachings, testimonies, videos and graphics", [
          "Plan content creation and media",
        ]),
        todo("Develop strategies for marketing and creating public awareness", ["Draft marketing and awareness ideas"]),
        todo("Identify churches, Christian organisations and ministries for potential partnerships", [
          "Identify partnerships and networking",
        ]),
        group(
          7,
          "Group session · Programmes and outreach",
          "Discuss ministry activities, events, communication, content creation, marketing, public awareness and potential partnerships. Online · Sunday.",
          ["Group session · Programmes and presence"]
        ),
      ],
      expectations: [
        "Proposed ministry programmes and activities.",
        "Initial activities calendar.",
        "Identified communication platforms.",
        "Content creation and media strategy.",
        "Marketing and outreach strategy.",
        "Potential partnerships.",
      ],
    },
    {
      week: 4,
      title: "Operations, Growth and Sustainability",
      focus: "Establishing how the ministry will operate, manage resources, evaluate progress and grow sustainably.",
      activities: [
        todo("Establish the ministry's administrative and operational procedures", [
          "Establish admin and operational procedures",
        ]),
        todo("Develop financial planning, budgeting and resource management guidelines", [
          "Develop financial and resource guidelines",
        ]),
        todo("Identify how contributions, donations and expenses will be managed transparently"),
        todo("Establish ways of monitoring progress, evaluating activities and receiving feedback", [
          "Set monitoring and evaluation habits",
        ]),
        todo("Develop strategies for ministry growth and expansion", ["Discuss growth, expansion and training"]),
        todo("Discuss leadership development and volunteer training"),
        todo("Establish plans for long-term sustainability and continuity", ["Establish long-term sustainability plans"]),
        group(
          7,
          "Group session · Operations and future growth",
          "Discuss administration, financial management, resource management, monitoring, evaluation, expansion, leadership development and sustainability. Online · Sunday.",
          ["Group session · Operations and future growth"]
        ),
      ],
      expectations: [
        "Proposed administrative and operational procedures.",
        "Financial and resource management plan.",
        "Monitoring and evaluation framework.",
        "Ministry growth and expansion strategy.",
        "Leadership development plan.",
        "Long-term sustainability plan.",
      ],
    },
    {
      week: 5,
      title: "Wrap-up and Launch",
      focus: "Bringing the four weeks together and agreeing how VOICES OF GOD launches.",
      activities: [
        todo("Review the ministry foundations from weeks 1–4"),
        todo("Finalise the vision, structure and programme documents"),
        todo("Agree on roles and a 90-day action plan"),
        todo("Plan the official launch and first public activity"),
        group(
          3,
          "Group session · Wrap-up and launch",
          "Final meeting: agree the foundation and the launch plan. Online · Wednesday.",
          ["Group session · Wrap-up and launch"]
        ),
      ],
      expectations: [
        "An agreed ministry foundation covering weeks 1–4.",
        "Clear roles and a 90-day plan.",
        "A date and plan for the launch.",
      ],
    },
  ],
  overall: [
    "Vision, mission and purpose.",
    "Ministry identity, branding and core values.",
    "Leadership and founders.",
    "Organisational structure.",
    "Target audience and community.",
    "Activities, programmes and events.",
    "Membership and participation.",
    "Rules, guidelines and policies.",
    "Communication and digital presence.",
    "Marketing and public awareness.",
    "Content creation and media.",
    "Partnerships and networking.",
    "Financial planning and resource management.",
    "Ministry operations and administration.",
    "Growth and expansion.",
    "Monitoring, evaluation and accountability.",
    "Long-term sustainability.",
  ],
  principle:
    "We are not simply building a ministry with a name; we are establishing a ministry with a clear purpose, strong foundations, responsible leadership and a lasting impact.",
};

export const PLAN = [CATEGORY_1, CATEGORY_2] as const;

export function planFor(slug: string) {
  return PLAN.find((c) => c.slug === slug) ?? null;
}
