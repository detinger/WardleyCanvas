// Six IT case studies built on real, publicly documented events. Each one practises the skills of
// the foundation modules on a situation people actually faced, with scaffolding that decreases
// from "Guided" to an independent capstone. Facts are limited to what the cited public sources
// report; the maps themselves are interpretations for learning, not the companies' own maps.

import { type ContentMeta, type LearningModule } from '../types';
import { REVIEWED_META, solution } from './helpers';

const REFERENCE_LINKS = [
  {
    id: 'wardley-maps-book',
    label: 'Simon Wardley — Wardley Maps (free online book)',
    url: 'https://archive.learnwardleymapping.com/book.html',
  },
];

/**
 * Case metadata: the shared fields plus the case's own public sources. The cases were rewritten on
 * 2026-12-03 and await human review: set reviewStatus to 'reviewed' (with the reviewer's name)
 * once someone has checked the facts against the sources.
 */
function caseMeta(...sources: ContentMeta['sources']): ContentMeta {
  return {
    ...REVIEWED_META,
    version: 1,
    reviewStatus: 'draft',
    reviewer: undefined,
    lastReviewed: '2026-12-03',
    sources: [...sources, ...REVIEWED_META.sources],
  };
}

// ---------------------------------------------------------------------------
// 1. AWS S3, February 2017: the status page that depended on what it reported
// ---------------------------------------------------------------------------

const s3StatusPage: LearningModule = {
  id: 'case-aws-s3-outage-2017',
  index: 9,
  title: 'When the status page went down too',
  tagline: 'AWS S3, February 2017: trace a value chain and find the dependency nobody drew.',
  conceptIds: ['anchor', 'user-need', 'value-chain', 'hidden-dependency'],
  caseStudy: { number: 1, guidance: 'Guided', estimatedMinutes: 20, industry: 'IT' },
  published: true,
  meta: caseMeta({
    label:
      'Amazon Web Services — Summary of the Amazon S3 Service Disruption in the Northern Virginia (US-EAST-1) Region (March 2017)',
    url: 'https://aws.amazon.com/message/41926/',
  }),
  explanation: `
## What happened

On **28 February 2017**, at 9:37 in the morning Pacific time, an engineer on Amazon's S3 team ran a routine command from an established playbook. It was meant to take a small number of servers out of a subsystem used by S3's billing process. One input was typed incorrectly, and a much larger set of servers was removed — including servers behind two subsystems every S3 request relies on: the **index** subsystem, which knows where every object lives, and the **placement** subsystem, which decides where new objects go.

Both had to be fully restarted. They had not been restarted at that scale for years, and the restart took hours. For most of the morning, S3 in the US-EAST-1 region could not serve requests, and a long list of websites and apps that stored images, files and data there broke with it.

## The twist

Customers' first question was: *is it us, or is it AWS?* The place to answer it was the **AWS Service Health Dashboard**. But AWS later reported that it could not update the dashboard's status for individual services, because the dashboard's administration console **depended on S3**. The page kept showing healthy services while S3 was down, and AWS fell back to posting updates on social media and a banner at the top of the page.

Afterwards AWS changed the dashboard to run across multiple regions, and changed the tool so it removes capacity more slowly and refuses to take a subsystem below its minimum.

## Why this is a mapping lesson

Nobody chose to make the status page depend on S3 — it was simply the obvious, reliable place to store things. A value chain drawn from the user's need makes such dependencies visible *before* they matter: the need is not "a status page", it is **a trustworthy answer during an outage**, and anything that answer depends on must not share the failure it reports.

## Your task

You are mapping from the point of view of an **on-call engineer at an AWS customer** during the outage. Complete the chain beneath the dashboard — including the dependency nobody drew — and record that risk as a note on the map.
`,
  examples: [
    {
      id: 's3-customer-shop',
      title: 'The same outage, seen by a customer’s online shop',
      description:
        'A shopper never sees S3, yet product pages stopped working because their images lived there. Visibility falls as you move down the chain; importance does not.',
      owmSource: `title Online shop on 28 February 2017

anchor Shopper [0.96, 0.32]
component Find and Buy a Product [0.88, 0.36]
component Product Pages [0.76, 0.56]
component Checkout [0.72, 0.62]
component Product Images [0.56, 0.60]
component Payment Provider [0.46, 0.80]
component S3 Object Storage [0.32, 0.82]
component Compute [0.14, 0.92]

Shopper->Find and Buy a Product
Find and Buy a Product->Product Pages
Find and Buy a Product->Checkout
Product Pages->Product Images
Checkout->Payment Provider
Product Images->S3 Object Storage
S3 Object Storage->Compute`,
      annotations: [
        'The shopper’s need is to find and buy something — not to load images from a storage service.',
        'Object storage sits low and far right: invisible to the shopper and a mature utility.',
        'One shared utility outage reached thousands of unrelated shops at once.',
      ],
    },
  ],
  challenge: {
    id: 'challenge-case-aws-s3-outage-2017',
    version: 1,
    title: 'Find the dependency nobody drew',
    objective:
      'Turn the starter into a connected value chain for trustworthy provider status, including what the dashboard itself depends on, and note the risk.',
    conceptIds: ['anchor', 'user-need', 'dependency', 'annotation'],
    starterOwm: `title AWS status during the S3 outage

anchor Customer On-call Engineer [0.96, 0.30]
component Trustworthy Provider Status [0.88, 0.34]
component Service Health Dashboard [0.78, 0.48]
Customer On-call Engineer->Trustworthy Provider Status
Trustworthy Provider Status->Service Health Dashboard`,
    instructions: [
      {
        id: 's1',
        instruction:
          'Select Customer On-call Engineer and write the need in the description: within minutes, know whether the problem is ours or our provider’s, so we can act and tell our own customers.',
      },
      {
        id: 's2',
        instruction:
          'Add what the dashboard needs to show status: the console staff use to publish updates, and the storage that console saves into (S3).',
      },
      {
        id: 's3',
        instruction:
          'Go one level deeper: S3 depends on its index and placement subsystems, which run on compute. Add a second way status reached people that day (social media updates).',
      },
      {
        id: 's4',
        instruction:
          'Add a note on the map describing the risk you found, connect everything, and check your map.',
      },
    ],
    validators: [
      {
        id: 'v1-anchor',
        kind: 'has-anchor',
        minCount: 1,
        description: 'The map has a user anchor',
        rationale: 'The chain needs a defined person whose need gives the map its purpose.',
      },
      {
        id: 'v2-need',
        kind: 'anchor-has-description',
        description: 'The anchor’s description states the need',
        rationale:
          'Writing the need — a trustworthy answer during an outage — stops the dashboard itself from becoming the purpose.',
      },
      {
        id: 'v3-components',
        kind: 'has-component',
        minCount: 6,
        description: 'The map has at least six components',
        rationale:
          'The lesson of this outage sits several levels below the visible dashboard; a short chain cannot show it.',
      },
      {
        id: 'v4-dependencies',
        kind: 'has-dependency',
        minCount: 6,
        description: 'The map has at least six dependencies',
        rationale:
          'Dependencies turn a list of parts into an explanation of how status is delivered.',
      },
      {
        id: 'v5-connected',
        kind: 'is-connected',
        description: 'Every component belongs to the engineer’s value chain',
        rationale: 'A disconnected component has no explained role in delivering the need.',
      },
      {
        id: 'v6-note',
        kind: 'has-annotation',
        minCount: 1,
        description: 'A note records the risk you found',
        rationale:
          'A map is a communication tool: the shared-failure risk should be visible to the next person who reads it.',
        nextStep: 'Add a note near the dashboard and S3 describing why the dependency matters.',
      },
    ],
    hints: [
      {
        level: 1,
        text: 'Ask what the dashboard must have in order to change a service from green to red — and where that is stored.',
      },
      {
        level: 2,
        text: 'A workable chain: Service Health Dashboard → Status Update Console → S3 Object Storage → index and placement subsystems → Compute.',
      },
      {
        level: 3,
        text: 'Connect Social Media Updates to Trustworthy Provider Status: it is a second, independent route for the same need.',
      },
    ],
    rubric: [
      {
        id: 'r1',
        description:
          'The anchor describes a real situation (an outage, a customer waiting) rather than a software feature',
        reflectionOnly: true,
      },
      {
        id: 'r2',
        description: 'Visibility decreases as the chain moves away from the engineer',
        reflectionOnly: true,
      },
      {
        id: 'r3',
        description:
          'The map makes it obvious that the status route and the thing it reports share a failure',
        reflectionOnly: true,
      },
    ],
    reflectionPrompts: [
      'Which other systems you know report on something they also depend on (monitoring, backups, incident chat)?',
      'Why is “trustworthy status during an outage” a better starting point than “build a status page”?',
    ],
    sampleSolution: {
      explanation:
        'One possible answer separates the need (a trustworthy answer) from the dashboard used to deliver it, and follows the dashboard down to the storage it shares with the services it reports on.',
      build: solution(
        `title AWS status during the S3 outage
anchor Customer On-call Engineer [0.96, 0.30]
component Trustworthy Provider Status [0.88, 0.34]
component Service Health Dashboard [0.78, 0.48]
component Social Media Updates [0.72, 0.88]
component Status Update Console [0.62, 0.40]
component S3 Object Storage [0.44, 0.82]
component S3 Index Subsystem [0.26, 0.40]
component S3 Placement Subsystem [0.24, 0.46]
component Compute [0.10, 0.92]
Customer On-call Engineer->Trustworthy Provider Status
Trustworthy Provider Status->Service Health Dashboard
Trustworthy Provider Status->Social Media Updates
Service Health Dashboard->Status Update Console
Status Update Console->S3 Object Storage
S3 Object Storage->S3 Index Subsystem
S3 Object Storage->S3 Placement Subsystem
S3 Index Subsystem->Compute
S3 Placement Subsystem->Compute`,
        (map, id) => {
          map.elements.find((e) => e.id === id('Customer On-call Engineer'))!.description =
            'Within minutes, needs to know whether the problem is ours or our provider’s, so we can act and tell our own customers.';
          map.annotations.push({
            id: 'case-1-note',
            text: 'Shared failure: the console that updates the dashboard stores its data in S3, so the dashboard cannot report an S3 outage.',
            x: 0.62,
            y: 0.6,
            number: 1,
          });
        },
      ),
    },
  },
  reflectionPrompts: [
    'What did following the chain below the dashboard reveal that a list of features would have hidden?',
    'If you ran the status page, which single change would you make first, and why?',
  ],
  conceptLinks: REFERENCE_LINKS,
};

// ---------------------------------------------------------------------------
// 2. Netflix 2008–2016: rent the commodity, build what makes the difference
// ---------------------------------------------------------------------------

const netflixCloud: LearningModule = {
  id: 'case-netflix-cloud-migration',
  index: 10,
  title: 'Netflix leaves the data centre',
  tagline:
    'Netflix, 2008–2016: rent commodity compute, build your own CDN — place components by the market, not by habit.',
  conceptIds: ['evolution', 'value-chain', 'build-buy'],
  caseStudy: { number: 2, guidance: 'Guided', estimatedMinutes: 25, industry: 'IT' },
  published: true,
  meta: caseMeta(
    {
      label: 'Netflix — Completing the Netflix Cloud Migration (February 2016)',
      url: 'https://about.netflix.com/en/news/completing-the-netflix-cloud-migration',
    },
    { label: 'Netflix Open Connect', url: 'https://openconnect.netflix.com/' },
  ),
  explanation: `
## What happened

In **August 2008** Netflix was still mostly a DVD-by-mail company running its own data centres. A major **database corruption** stopped it from shipping DVDs to members for three days. Netflix's own account of the migration names this as the moment it decided to move away from vertically scaled, single points of failure in its own data centres towards horizontally scalable, distributed systems in the public cloud.

The move took about **seven years**. Netflix did not "lift and shift": it rebuilt the service as many small cloud-native services, moving the customer-facing parts first and billing and member data last. In **January 2016** it shut down the last data-centre parts of its streaming service. Along the way it built practices that later spread through the industry, such as deliberately killing servers in production (Chaos Monkey, 2011) to prove the system survives failure.

## The surprising part

The same company that stopped running its own servers decided to **build its own content delivery network**. Commercial CDNs were a mature product, and Netflix had been using them. But from **2012** it rolled out **Open Connect**: its own caching appliances, offered to internet service providers at no charge and placed inside their networks, so popular titles are stored close to viewers before they press play.

So Netflix rented the commodity (compute, storage) and built the thing that, at its scale, made the difference to members: video that starts instantly and doesn't buffer. It also invested heavily in **recommendations** — famously offering a one-million-dollar prize (2006–2009) for a better algorithm.

## Why this is a mapping lesson

Evolution describes the **market**, not your own implementation. Compute was a commodity whether Netflix ran it or not. A CDN was a product — yet building one can still be rational when your scale and needs differ from the market's. A map lets you have that argument out loud instead of by habit.

## Your task

Map today's streaming service from the member's point of view, with two branches — playback and the personalised home screen — and place each component by its market maturity. Describe at least one placement so someone can disagree with it.
`,
  examples: [
    {
      id: 'netflix-2008',
      title: 'Before: Netflix in August 2008',
      description:
        'Everything rested on one large database in Netflix’s own data centre — a single point of failure for the whole business.',
      owmSource: `title Netflix in August 2008

anchor Member [0.96, 0.32]
component Get DVDs and Stream Films [0.88, 0.36]
component Website [0.76, 0.58]
component DVD Shipping Operations [0.70, 0.45]
component Monolithic Application [0.56, 0.40]
component Central Relational Database [0.40, 0.62]
component Own Data Centre [0.18, 0.55]

Member->Get DVDs and Stream Films
Get DVDs and Stream Films->Website
Get DVDs and Stream Films->DVD Shipping Operations
Website->Monolithic Application
DVD Shipping Operations->Monolithic Application
Monolithic Application->Central Relational Database
Central Relational Database->Own Data Centre`,
      annotations: [
        'Database corruption here stopped DVD shipping for three days.',
        'The data centre sits left of where the market already was: running your own hardware was a choice, not a necessity.',
        'Both branches meet in one application and one database — a single point of failure.',
      ],
    },
  ],
  challenge: {
    id: 'challenge-case-netflix-cloud-migration',
    version: 1,
    title: 'Map streaming after the move',
    objective:
      'Build a connected, branching map of Netflix streaming and spread its components across the evolution axis by market maturity.',
    conceptIds: ['dependency', 'branching-chain', 'evolution'],
    starterOwm: `title Netflix streaming after the cloud move
anchor Member [0.97, 0.30]
component Instant Smooth Playback [0.90, 0.36]
component Personalised Home Screen [0.82, 0.42]
component Cloud Compute and Storage [0.14, 0.92]
Member->Instant Smooth Playback
Member->Personalised Home Screen`,
    instructions: [
      {
        id: 's1',
        instruction:
          'Playback branch: add the player apps on TVs and phones, the content delivery network (Open Connect), the video encoding pipeline and the ISP networks the CDN sits inside.',
      },
      {
        id: 's2',
        instruction:
          'Home-screen branch: add the recommendation algorithms and the viewing-history data they learn from.',
      },
      {
        id: 's3',
        instruction:
          'Connect both branches down to Cloud Compute and Storage, then place each component by market maturity: compute as a commodity, recommendations as custom-built.',
      },
      {
        id: 's4',
        instruction:
          'Describe the CDN’s placement: commercial CDNs were a mature product, yet Netflix built its own. Where does it belong, and why?',
      },
    ],
    validators: [
      {
        id: 'v1-components',
        kind: 'has-component',
        minCount: 8,
        description: 'The map has at least eight components',
        rationale:
          'Both branches — playback and personalisation — need enough depth to show where the differentiation is.',
      },
      {
        id: 'v2-dependencies',
        kind: 'has-dependency',
        minCount: 9,
        description: 'The map has at least nine dependencies',
        rationale: 'Streaming is a branching system, not a straight line of features.',
      },
      {
        id: 'v3-connected',
        kind: 'is-connected',
        description: 'Every component serves the member',
        rationale: 'Connectivity makes the purpose of each component explicit.',
      },
      {
        id: 'v4-stages',
        kind: 'multi-stage',
        description: 'Components span multiple evolution stages',
        rationale:
          'The whole point of the case: some parts are rented as commodities, others built because they make the difference.',
      },
      {
        id: 'v5-description',
        kind: 'component-has-description',
        description: 'At least one component explains its placement',
        rationale: 'A position is a judgement; recording why makes it open to challenge.',
      },
    ],
    hints: [
      {
        level: 1,
        text: 'Follow one press of “play”: the app asks for a stream, the CDN serves an encoded file, and the CDN box sits inside an ISP’s network.',
      },
      {
        level: 2,
        text: 'Recommendations depend on viewing-history data; both run on cloud compute. Recommendations are far left (custom), compute far right (commodity).',
      },
      {
        level: 3,
        text: 'A CDN is a product in the market (around 0.6–0.7 evolution) even though Netflix built its own; the description is where you explain the exception.',
      },
    ],
    rubric: [
      {
        id: 'r1',
        description:
          'The map contains two genuine branches that meet only in shared infrastructure',
        reflectionOnly: true,
      },
      {
        id: 'r2',
        description: 'Components are placed by market maturity, not by whether Netflix built them',
        reflectionOnly: true,
      },
      {
        id: 'r3',
        description: 'The description gives a reason, an observation or an uncertainty',
        reflectionOnly: true,
      },
    ],
    reflectionPrompts: [
      'Under what conditions does building your own version of a product-stage component make sense?',
      'Which component on your map would a start-up rival find hardest to copy, and why?',
    ],
    sampleSolution: {
      explanation:
        'This answer rents commodity compute, keeps recommendations custom, and places the CDN as a product while explaining why Netflix built its own anyway. The sourcing shades make the choice visible on the map: Open Connect and the recommender are built (light), cloud compute is bought (mid-grey).',
      build: solution(
        `title Netflix streaming after the cloud move
anchor Member [0.97, 0.30]
component Instant Smooth Playback [0.90, 0.36]
component Personalised Home Screen [0.82, 0.42]
component Player Apps [0.76, 0.62]
component Recommendation Algorithms [0.64, 0.26]
component Open Connect CDN [0.56, 0.62]
component Viewing History Data [0.46, 0.52]
component Video Encoding Pipeline [0.40, 0.44]
component ISP Networks [0.24, 0.86]
component Cloud Compute and Storage [0.14, 0.92]
Member->Instant Smooth Playback
Member->Personalised Home Screen
Instant Smooth Playback->Player Apps
Instant Smooth Playback->Open Connect CDN
Personalised Home Screen->Recommendation Algorithms
Recommendation Algorithms->Viewing History Data
Open Connect CDN->Video Encoding Pipeline
Open Connect CDN->ISP Networks
Player Apps->Cloud Compute and Storage
Viewing History Data->Cloud Compute and Storage
Video Encoding Pipeline->Cloud Compute and Storage
build Open Connect CDN
build Recommendation Algorithms
buy Cloud Compute and Storage`,
        (map, id) => {
          map.elements.find((e) => e.id === id('Open Connect CDN'))!.description =
            'CDNs are a mature product, so it sits in the product stage. Netflix built its own anyway: at its traffic volume, appliances inside ISP networks gave better playback and cost than buying the product.';
          map.elements.find((e) => e.id === id('Cloud Compute and Storage'))!.description =
            'Rented from a public cloud since the migration: equivalent capacity is available from several providers.';
        },
      ),
    },
  },
  reflectionPrompts: [
    'How did placing the CDN by market maturity, rather than by “we built it”, change the conversation?',
    'What would have to be true for Netflix to hand its CDN back to the market?',
  ],
  conceptLinks: REFERENCE_LINKS,
};

// ---------------------------------------------------------------------------
// 3. Container orchestration 2014–2018: movement you could see coming
// ---------------------------------------------------------------------------

const orchestrationWars: LearningModule = {
  id: 'case-container-orchestration',
  index: 11,
  title: 'The container orchestration wars',
  tagline:
    'From Google’s Borg to managed Kubernetes in four years: draw movement, and the signals that justify it.',
  conceptIds: ['evolution', 'movement', 'annotation'],
  caseStudy: { number: 3, guidance: 'Supported', estimatedMinutes: 30, industry: 'IT' },
  published: true,
  meta: caseMeta({
    label: 'Kubernetes blog — Borg: The Predecessor to Kubernetes (April 2015)',
    url: 'https://kubernetes.io/blog/2015/04/borg-predecessor-to-kubernetes/',
  }),
  explanation: `
## What happened

For more than a decade, Google ran its services on **Borg**, an internal cluster manager that packed containers onto shared machines. It was a genuine competitive advantage, and nobody outside Google could buy it.

Then the market moved, fast:

- **2013** — Docker made Linux containers easy for every developer to build and run.
- **2014** — Google announced **Kubernetes**, an open-source orchestrator built on the lessons of Borg.
- **2015** — Kubernetes 1.0 was released and donated to the new Cloud Native Computing Foundation. The Open Container Initiative started standardising the container image and runtime formats. Google launched a managed Kubernetes service.
- **2016–2017** — Teams had to choose between **Docker Swarm**, **Apache Mesos** with Marathon, HashiCorp **Nomad** and Kubernetes. In 2017 Docker itself added Kubernetes support alongside Swarm.
- **2018** — Microsoft and Amazon made their managed Kubernetes services generally available. Mesosphere, the main company behind Mesos, renamed itself D2iQ in 2019 and shifted its focus to Kubernetes.

In four years, container orchestration went from a few companies' custom-built advantage to something you could rent with a few clicks.

## Why this is a mapping lesson

Evolution is not a forecast you can date precisely, but it leaves **signals**: open standards, competing products converging, big vendors offering it as a service. An **evolve arrow** is a hypothesis about movement, backed by such signals. Drawn in time, it changes decisions — such as whether to build your own scheduler or wait for the market.

## Your task

It is **late 2016**. You lead the platform team at a mid-sized online retailer whose engineers deploy onto virtual machines with home-grown scripts. Leadership asks: should we build our own container platform? Map the current landscape, draw the movements you expect, and note the open question.
`,
  examples: [
    {
      id: 'borg-inside-google',
      title: 'Borg inside Google: an advantage nobody else could buy',
      description:
        'For years only Google had this capability. Kubernetes gave its ideas to the whole market — and moved the component to the right for everyone.',
      owmSource: `title Borg inside Google

anchor Google Engineer [0.96, 0.30]
component Run Services at Planet Scale [0.88, 0.32]
component Borg Cluster Manager [0.66, 0.18]
component Linux Containers [0.46, 0.40]
component Commodity Servers [0.26, 0.82]
component Google Data Centres [0.12, 0.60]

Google Engineer->Run Services at Planet Scale
Run Services at Planet Scale->Borg Cluster Manager
Borg Cluster Manager->Linux Containers
Linux Containers->Commodity Servers
Commodity Servers->Google Data Centres

evolve Borg Cluster Manager 0.62`,
      annotations: [
        'Borg sits in Genesis/Custom: unique to Google and a real advantage.',
        'The arrow shows what Kubernetes did: the same ideas, open-sourced, moving towards product.',
        'Opening up your advantage can be a deliberate play: it shifts the market towards your cloud.',
      ],
    },
  ],
  challenge: {
    id: 'challenge-case-container-orchestration',
    version: 1,
    title: 'Should we build our own container platform?',
    objective:
      'Map the retailer’s platform in late 2016, draw at least two justified movements, and note the question the team must answer.',
    conceptIds: ['evolution', 'movement', 'annotation', 'rationale'],
    starterOwm: `title Container platform decision, late 2016
anchor Product Engineer [0.96, 0.30]
component Reliable Service Deployment [0.88, 0.35]
component Deployment Pipeline [0.76, 0.52]
component Container Orchestration [0.62, 0.32]
component Container Runtime [0.46, 0.55]
component Virtual Machines [0.18, 0.88]
Product Engineer->Reliable Service Deployment
Reliable Service Deployment->Deployment Pipeline
Deployment Pipeline->Container Orchestration
Container Orchestration->Container Runtime
Container Runtime->Virtual Machines`,
    instructions: [
      {
        id: 's1',
        instruction:
          'Add the container image registry the pipeline pushes to, and the cluster operations skills the orchestrator needs. Connect both.',
      },
      {
        id: 's2',
        instruction:
          'Draw an evolve arrow for Container Orchestration (product, heading for commodity) and for Container Runtime (being standardised).',
      },
      {
        id: 's3',
        instruction:
          'Give each movement a rationale that names a signal: Kubernetes 1.0 under a neutral foundation, the Open Container Initiative, a managed service from a major cloud.',
      },
      {
        id: 's4',
        instruction:
          'Add a note for the open question (Swarm, Mesos, Nomad or Kubernetes?) and describe Cluster Operations Skills: what happens to them if orchestration becomes a utility?',
      },
    ],
    validators: [
      {
        id: 'v1-stages',
        kind: 'multi-stage',
        description: 'The map spans more than one evolution stage',
        rationale:
          'Movement only means something when current positions are already differentiated.',
      },
      {
        id: 'v2-movement',
        kind: 'has-evolution-movement',
        minCount: 2,
        description: 'At least two movements are shown',
        rationale:
          'Orchestration and the runtime were both moving; one arrow tells half the story.',
      },
      {
        id: 'v3-rationale',
        kind: 'evolution-has-rationale',
        description: 'A movement explains its reasoning',
        rationale:
          'Movement is a hypothesis; naming the signal behind it lets others test it as the market changes.',
      },
      {
        id: 'v4-note',
        kind: 'has-annotation',
        minCount: 1,
        description: 'The map records the open question',
        rationale: 'Visible uncertainty invites the right conversation before money is committed.',
      },
      {
        id: 'v5-description',
        kind: 'component-has-description',
        description: 'At least one component explains a judgement',
        rationale: 'Descriptions let reviewers challenge placements rather than guess at them.',
      },
    ],
    hints: [
      {
        level: 1,
        text: 'Which components on this map were the subject of open standards, open source or managed offerings between 2014 and 2018?',
      },
      {
        level: 2,
        text: 'Evolve Container Orchestration to about 0.80 and Container Runtime to about 0.85.',
      },
      {
        level: 3,
        text: 'Cluster operations skills move the other way in importance: if orchestration becomes a utility, the hard-won skill of running it yourself is worth less.',
      },
    ],
    rubric: [
      {
        id: 'r1',
        description: 'Each movement names an observable signal, not a hope',
        reflectionOnly: true,
      },
      {
        id: 'r2',
        description: 'The note captures a question a decision depends on',
        reflectionOnly: true,
      },
      {
        id: 'r3',
        description: 'The map would support a clear answer to “should we build our own?”',
        reflectionOnly: true,
      },
    ],
    reflectionPrompts: [
      'Looking back from today, which of your 2016 movements turned out right, and which signal mattered most?',
      'What would the retailer have lost by building its own orchestrator in 2016?',
    ],
    sampleSolution: {
      explanation:
        'This answer treats orchestration and the runtime as moving towards commodity, with signals named, and flags the competing products as the open question.',
      build: solution(
        `title Container platform decision, late 2016
anchor Product Engineer [0.96, 0.30]
component Reliable Service Deployment [0.88, 0.35]
component Deployment Pipeline [0.76, 0.52]
component Container Orchestration [0.62, 0.32]
component Container Image Registry [0.52, 0.62]
component Container Runtime [0.46, 0.55]
component Cluster Operations Skills [0.40, 0.24]
component Virtual Machines [0.18, 0.88]
Product Engineer->Reliable Service Deployment
Reliable Service Deployment->Deployment Pipeline
Deployment Pipeline->Container Orchestration
Deployment Pipeline->Container Image Registry
Container Orchestration->Container Runtime
Container Orchestration->Cluster Operations Skills
Container Runtime->Virtual Machines
Container Image Registry->Virtual Machines
evolve Container Orchestration 0.80
evolve Container Runtime 0.85`,
        (map, id) => {
          map.evolutions.find((m) => m.elementId === id('Container Orchestration'))!.rationale =
            'Kubernetes 1.0 sits under a neutral foundation, rivals are converging on it, and Google already sells it as a managed service; the other big clouds are likely to follow.';
          map.evolutions.find((m) => m.elementId === id('Container Runtime'))!.rationale =
            'The Open Container Initiative is standardising image and runtime formats, so runtimes become interchangeable.';
          map.elements.find((e) => e.id === id('Cluster Operations Skills'))!.description =
            'Scarce and valuable today; if orchestration becomes a rented utility, running clusters ourselves stops being an advantage.';
          map.annotations.push({
            id: 'case-3-note',
            text: 'Open question: Swarm, Mesos, Nomad or Kubernetes? Betting on the loser means a second migration.',
            x: 0.66,
            y: 0.5,
            number: 1,
          });
        },
      ),
    },
  },
  reflectionPrompts: [
    'How would your answer to “build our own?” change if you had drawn the map in 2014 instead of 2016?',
    'Which signals would you watch today for a component you think is about to commoditise?',
  ],
  conceptLinks: REFERENCE_LINKS,
};

// ---------------------------------------------------------------------------
// 4. COBOL and the 2020 unemployment surge: inertia under pressure
// ---------------------------------------------------------------------------

const cobolUnemployment: LearningModule = {
  id: 'case-cobol-unemployment-2020',
  index: 12,
  title: 'COBOL and the 2020 unemployment surge',
  tagline:
    'Spring 2020: decades-old benefit systems meet record demand. Expose inertia and the pressure behind it.',
  conceptIds: ['inertia', 'climate', 'movement'],
  caseStudy: { number: 4, guidance: 'Supported', estimatedMinutes: 35, industry: 'IT' },
  published: true,
  meta: caseMeta(
    {
      label:
        'U.S. Government Accountability Office — Agencies Need to Develop Modernization Plans for Critical Legacy Systems (GAO-19-471, 2019)',
      url: 'https://www.gao.gov/products/gao-19-471',
    },
    { label: 'U.S. Department of Labor — weekly unemployment insurance claims reports, 2020' },
  ),
  explanation: `
## What happened

In March 2020, as the COVID-19 pandemic shut down large parts of the economy, unemployment claims in the United States exploded. In a normal week a few hundred thousand people file a new claim; in the week ending **28 March 2020**, the Department of Labor counted nearly **6.9 million**.

Claims are processed by each state's own unemployment insurance system, and many of those systems are decades old — mainframe applications whose eligibility and payment rules are written in **COBOL**. Websites crashed, call centres were overwhelmed, and people waited weeks for money they urgently needed. In early April, the Governor of New Jersey publicly appealed for **volunteers who knew COBOL**, a language most universities had stopped teaching long ago; several other states reported similar shortages.

The pressure was not only volume. On 27 March, the CARES Act created new benefits, including **Pandemic Unemployment Assistance** for self-employed and gig workers who had never been covered before. Each state had to add new eligibility rules to its systems, quickly — exactly the kind of change that is slow in a large, old, poorly understood codebase.

## The nuance

The mainframes themselves mostly coped; they are mature, reliable machines. The bottlenecks were the parts around them: web front ends, identity checks, and above all the speed of **changing the rules**. Many states quickly adopted commercial identity-verification services and cloud-hosted claim forms, while the core rules stayed where they were.

## Why this is a mapping lesson

**Inertia** is resistance to change. Here it came from many places at once: rules embedded in code nobody fully understands, scarce skills, procurement cycles, and the simple fact that the system had worked for decades — *past success creates inertia*. A map shows where that inertia sits, which parts can move quickly around it, and which climatic pattern explains it.

## Your task

Map a state unemployment system in spring 2020 from the claimant's point of view. Mark where inertia sits, draw the movements that were possible quickly, and assess the climatic pattern behind the resistance.
`,
  examples: [
    {
      id: 'pua-rule-change',
      title: 'One new rule, many old layers',
      description:
        'Pandemic Unemployment Assistance had to reach gig workers fast, but every new rule had to be written into decades-old eligibility code.',
      owmSource: `title Adding Pandemic Unemployment Assistance

anchor Gig Worker [0.96, 0.30]
component Pandemic Unemployment Assistance [0.86, 0.20]
component New Eligibility Rules [0.70, 0.18]
component COBOL Eligibility Code [0.52, 0.42]
component Benefit Payments [0.40, 0.70]
component Mainframe Platform [0.20, 0.72]

Gig Worker->Pandemic Unemployment Assistance
Pandemic Unemployment Assistance->New Eligibility Rules
New Eligibility Rules->COBOL Eligibility Code
COBOL Eligibility Code->Benefit Payments
Benefit Payments->Mainframe Platform`,
      annotations: [
        'The benefit itself was new (Genesis) — created by law in March 2020.',
        'The rules had to be implemented in code that is decades old and hard to change.',
        'The mainframe is a mature product; the constraint was the code and skills, not the machine.',
      ],
    },
  ],
  challenge: {
    id: 'challenge-case-cobol-unemployment-2020',
    version: 1,
    title: 'Map pressure and resistance',
    objective:
      'Complete the map, mark at least two sources of inertia, draw two justified movements, and assess the climatic pattern behind the resistance.',
    conceptIds: ['inertia', 'climate-assessment', 'movement', 'annotation'],
    starterOwm: `title State unemployment insurance, spring 2020
anchor Unemployed Worker [0.96, 0.30]
component Benefits Paid Quickly and Correctly [0.88, 0.32]
component Online Claim Application [0.78, 0.50]
component COBOL Eligibility Rules [0.55, 0.38]
component Mainframe Platform [0.20, 0.75]
Unemployed Worker->Benefits Paid Quickly and Correctly
Benefits Paid Quickly and Correctly->Online Claim Application
Online Claim Application->COBOL Eligibility Rules`,
    instructions: [
      {
        id: 's1',
        instruction:
          'Complete the chain: identity verification, the call centre, batch payment processing, the claims database and the COBOL programming skills the rules depend on. Connect everything down to the mainframe.',
      },
      {
        id: 's2',
        instruction:
          'Mark inertia (Inspector → Evolution → “Has inertia”) on at least two components where resistance to change sits.',
      },
      {
        id: 's3',
        instruction:
          'Draw movements for what could change quickly around the core — for example the claim form and identity verification moving to products — each with a rationale.',
      },
      {
        id: 's4',
        instruction:
          'In Analysis → Climate, assess “Past success creates inertia” for this map, and add a note naming the riskiest assumption.',
      },
    ],
    validators: [
      {
        id: 'v1-inertia',
        kind: 'has-inertia',
        minCount: 2,
        description: 'At least two components are marked with inertia',
        rationale:
          'Inertia here came from several places — code, skills, platform — and each needs a different response.',
      },
      {
        id: 'v2-movement',
        kind: 'has-evolution-movement',
        minCount: 2,
        description: 'At least two movements are shown',
        rationale: 'The map should show what could move quickly around the parts that could not.',
      },
      {
        id: 'v3-rationale',
        kind: 'evolution-has-rationale',
        description: 'A movement explains why it is possible',
        rationale: 'A movement without a reason is a wish; with one, it is a plan to test.',
      },
      {
        id: 'v4-climate',
        kind: 'has-climate-assessment',
        minCount: 1,
        description: 'A climatic pattern is assessed with a rationale',
        rationale:
          'Naming the pattern behind the resistance separates the problem from the people working inside it.',
      },
      {
        id: 'v5-note',
        kind: 'has-annotation',
        minCount: 1,
        description: 'A note records a risk or assumption',
        rationale: 'Modernisation under pressure fails on unexamined assumptions; write them down.',
      },
    ],
    hints: [
      {
        level: 1,
        text: 'Ask where change was slowest in spring 2020: the machine, the code, the people who understand it, or the process to buy something new?',
      },
      {
        level: 2,
        text: 'COBOL Eligibility Rules and COBOL Programming Skills are good inertia candidates; the mainframe is reliable but hard to leave.',
      },
      {
        level: 3,
        text: 'Online Claim Application and Identity Verification could move to products (about 0.8): states adopted cloud forms and commercial ID verification within months.',
      },
    ],
    rubric: [
      {
        id: 'r1',
        description: 'Inertia is placed where resistance actually sits, not just on “old” things',
        reflectionOnly: true,
      },
      {
        id: 'r2',
        description: 'The movements are achievable around the core rather than a full rewrite',
        reflectionOnly: true,
      },
      {
        id: 'r3',
        description: 'The climate assessment refers to this map, not to legacy systems in general',
        reflectionOnly: true,
      },
    ],
    reflectionPrompts: [
      'Which source of inertia would you tackle first after the crisis, and why that one?',
      'What would a full rewrite during the surge have risked compared with changing the edges?',
    ],
    sampleSolution: {
      explanation:
        'This answer marks inertia on the rules and the skills behind them, moves the claimant-facing edges to products, and names past success as the climatic pattern.',
      build: solution(
        `title State unemployment insurance, spring 2020
anchor Unemployed Worker [0.96, 0.30]
component Benefits Paid Quickly and Correctly [0.88, 0.32]
component Online Claim Application [0.78, 0.50]
component Call Centre [0.74, 0.72]
component Identity Verification [0.66, 0.46]
component COBOL Eligibility Rules [0.55, 0.38]
component Batch Payment Processing [0.42, 0.60]
component Claims Database [0.36, 0.64]
component COBOL Programming Skills [0.30, 0.70]
component Mainframe Platform [0.20, 0.75]
Unemployed Worker->Benefits Paid Quickly and Correctly
Benefits Paid Quickly and Correctly->Online Claim Application
Benefits Paid Quickly and Correctly->Call Centre
Online Claim Application->Identity Verification
Online Claim Application->COBOL Eligibility Rules
Call Centre->COBOL Eligibility Rules
COBOL Eligibility Rules->Batch Payment Processing
COBOL Eligibility Rules->Claims Database
COBOL Eligibility Rules->COBOL Programming Skills
Batch Payment Processing->Mainframe Platform
Claims Database->Mainframe Platform
evolve Online Claim Application 0.80
evolve Identity Verification 0.78`,
        (map, id) => {
          map.elements.find((e) => e.id === id('COBOL Eligibility Rules'))!.inertia = true;
          map.elements.find((e) => e.id === id('COBOL Programming Skills'))!.inertia = true;
          map.evolutions.find((m) => m.elementId === id('Online Claim Application'))!.rationale =
            'Hosted form and case-management products can absorb surges and be configured in weeks, without touching the core rules.';
          map.evolutions.find((m) => m.elementId === id('Identity Verification'))!.rationale =
            'Commercial identity-verification services exist and can be bought quickly; fraud surged as claims grew.';
          map.annotations.push({
            id: 'case-4-note',
            text: 'Riskiest assumption: new front ends can feed the COBOL rules without changing them.',
            x: 0.62,
            y: 0.62,
            number: 1,
          });
          map.analysis.climate.push({
            id: 'case-4-climate',
            catalogId: 'cp-003',
            appliesToIds: [id('COBOL Eligibility Rules'), id('Mainframe Platform')],
            state: 'applies',
            rationale:
              'The system paid benefits reliably for decades, so there was never a crisis to justify replacing it — until the surge arrived and the rules had to change faster than the code allowed.',
            evidenceIds: [],
            confidence: 'high',
            owner: 'Department IT leadership',
          });
        },
      ),
    },
  },
  reflectionPrompts: [
    'How would you separate the technical risk of modernising from the organisational inertia around it?',
    'Which part of your own organisation has been “working fine for decades”, and what would a surge expose?',
  ],
  conceptLinks: REFERENCE_LINKS,
};

// ---------------------------------------------------------------------------
// 5. AI coding assistants 2021–2024: strategy in a commoditising market
// ---------------------------------------------------------------------------

const aiCodingAssistants: LearningModule = {
  id: 'case-ai-coding-assistants',
  index: 13,
  title: 'AI coding assistants',
  tagline:
    '2021–2024: code completion goes from novelty to commodity in three years. Where should a developer-tools company play?',
  conceptIds: ['evidence', 'climate', 'doctrine', 'gameplay'],
  caseStudy: { number: 5, guidance: 'Supported', estimatedMinutes: 40, industry: 'IT' },
  published: true,
  meta: caseMeta({
    label:
      'Peng, Kalliamvakou, Cihon and Demirer — The Impact of AI on Developer Productivity: Evidence from GitHub Copilot (2023)',
    url: 'https://arxiv.org/abs/2302.06590',
  }),
  explanation: `
## What happened

In **June 2021** GitHub released a technical preview of **Copilot**, an AI pair programmer built on an OpenAI model trained on public code. It suggested whole lines and functions as you typed. A year later, in **June 2022**, it became generally available as a paid product for individual developers.

Then the market filled up. Amazon, Google, JetBrains and many start-ups shipped their own assistants; open models specialised for code appeared, such as Meta's Code Llama (2023); and the price of calling a capable model through an API fell steeply as providers competed. By 2024 "AI code completion" was a standard feature that developers expected in their editor, often bundled at no extra charge.

The evidence on value was promising but narrow. In a widely cited randomised experiment, developers with Copilot completed a set programming task — writing an HTTP server in JavaScript — **55.8% faster** than a control group. But it was one task, in a controlled setting, measuring speed rather than the quality of code in long-lived systems.

## The strategic problem

Imagine you lead product at a mid-sized developer-tools company (code review, CI) in **2024**. Your board asks for "an AI strategy". Completion is commoditising and model access is a rented utility — so building another autocomplete is a race to the bottom. What is still scarce: understanding a **specific codebase**, checking that a suggested change is **safe**, and fitting it into the team's **review workflow**.

## Why this is a mapping lesson

This case combines everything: a map that separates commodity from differentiating parts, **evidence** with honest limits, a **climatic pattern** (competition drives commoditisation), a **doctrine** principle, and a **gameplay hypothesis** with a leading signal, a risk and a stop condition. "AI will make us more productive" is not a strategy; "if codebase-aware review suggestions cut review time without more escaped defects, expand the pilot" is.

## Your task

Map the landscape, add evidence, assess one climatic pattern and one doctrine principle, and write a testable gameplay hypothesis.
`,
  examples: [
    {
      id: 'copilot-2021',
      title: 'June 2021: a novelty on top of commodity infrastructure',
      description:
        'In 2021, AI code completion was in Genesis — but it already stood on commodity compute and a fast-maturing model market.',
      owmSource: `title AI code completion in June 2021

anchor Developer [0.96, 0.30]
component Write Code Faster [0.88, 0.34]
component AI Code Completion [0.74, 0.14]
component Large Code Model [0.56, 0.18]
component Public Code Corpus [0.40, 0.60]
component GPU Compute [0.16, 0.76]

Developer->Write Code Faster
Write Code Faster->AI Code Completion
AI Code Completion->Large Code Model
Large Code Model->Public Code Corpus
Large Code Model->GPU Compute

evolve AI Code Completion 0.72`,
      annotations: [
        'Completion was new in 2021 — few people had used anything like it.',
        'The arrow shows the next three years: many competitors, bundled at no extra cost.',
        'The training data was public; what it was trained on was never the moat.',
      ],
    },
  ],
  challenge: {
    id: 'challenge-case-ai-coding-assistants',
    version: 1,
    title: 'Write an AI strategy you could test',
    objective:
      'Map the 2024 landscape, add evidence with its limits, assess climate and doctrine, and write a gameplay hypothesis with a signal, a risk and a stop condition.',
    conceptIds: ['evidence', 'climate-assessment', 'doctrine-assessment', 'gameplay-hypothesis'],
    starterOwm: `title AI for code review, 2024
anchor Software Developer [0.96, 0.30]
component Ship Correct Changes Faster [0.88, 0.32]
component Editor and Review Integration [0.78, 0.55]
component Foundation Model API [0.38, 0.72]
component GPU Compute [0.15, 0.82]
Software Developer->Ship Correct Changes Faster
Ship Correct Changes Faster->Editor and Review Integration
Editor and Review Integration->Foundation Model API
Foundation Model API->GPU Compute`,
    instructions: [
      {
        id: 's1',
        instruction:
          'Complete the chain: code suggestions, codebase context retrieval, evaluation and guardrails (tests, static analysis, policy checks) and the source repository. Place completion near commodity and context and evaluation further left.',
      },
      {
        id: 's2',
        instruction:
          'Analysis → Evidence: add the Copilot experiment (55.8% faster on one task) and state its limits in the claim.',
      },
      {
        id: 's3',
        instruction:
          'Assess “Competition drives commoditisation” for completion and model access, and one doctrine principle (for example “Focus on user needs”). Link at least one assessment to the evidence.',
      },
      {
        id: 's4',
        instruction:
          'Add a gameplay hypothesis with an intended effect, a rationale, a leading signal, a risk and a stop condition.',
      },
    ],
    validators: [
      {
        id: 'v1-components',
        kind: 'has-component',
        minCount: 8,
        description: 'The map contains at least eight components',
        rationale:
          'A strategy needs the workflow, context, evaluation, suggestions, model, repository and infrastructure — not only an AI endpoint.',
      },
      {
        id: 'v2-connected',
        kind: 'is-connected',
        description: 'Every component serves the developer’s outcome',
        rationale: 'Connecting the chain exposes why each technical capability is in scope.',
      },
      {
        id: 'v3-stages',
        kind: 'multi-stage',
        description: 'The map separates emerging and commodity capabilities',
        rationale:
          'Treating completion, models, context and evaluation as equally mature hides where differentiation is still possible.',
      },
      {
        id: 'v4-climate',
        kind: 'has-climate-assessment',
        minCount: 1,
        description: 'A climatic pattern is assessed with a rationale',
        rationale:
          'Market pressure should be stated explicitly rather than smuggled into a technology recommendation.',
      },
      {
        id: 'v5-doctrine',
        kind: 'has-doctrine-assessment',
        minCount: 1,
        description: 'A doctrine principle is assessed with a rationale',
        rationale:
          'How the team works decides whether the experiment can produce trustworthy learning.',
      },
      {
        id: 'v6-gameplay',
        kind: 'has-gameplay-hypothesis',
        minCount: 1,
        description: 'A hypothesis includes a rationale, a signal and a risk',
        rationale: 'A strategy should be observable and revisable, not a confident prediction.',
      },
      {
        id: 'v7-evidence',
        kind: 'assessment-has-evidence',
        description: 'At least one assessment is linked to evidence',
        rationale:
          'Evidence makes strategic claims inspectable and gives the team a reason to update the map.',
      },
      {
        id: 'v8-stop',
        kind: 'custom',
        description: 'The hypothesis includes a stop condition',
        rationale: 'A pre-agreed stop condition limits harm and prevents escalating commitment.',
        nextStep: 'Add a concrete condition that would stop or redesign the pilot.',
        predicate: (map) =>
          map.analysis.gameplay.some((item) =>
            (item.stopConditions ?? []).some((value) => value.trim()),
          ),
      },
    ],
    hints: [
      {
        level: 1,
        text: 'Separate codebase context from evaluation and guardrails: they carry different evidence and different risks.',
      },
      {
        level: 2,
        text: 'Write the evidence honestly: “55.8% faster on one HTTP-server task in a controlled experiment; quality and long-term maintenance not measured.”',
      },
      {
        level: 3,
        text: 'A good hypothesis tests speed against a safety measure (escaped defects, reverted changes) and stops if quality worsens.',
      },
    ],
    rubric: [
      {
        id: 'r1',
        description: 'The evidence states what was measured and what was not',
        reflectionOnly: true,
      },
      {
        id: 'r2',
        description: 'The hypothesis balances speed with a quality or safety measure',
        reflectionOnly: true,
      },
      {
        id: 'r3',
        description: 'The strategy avoids competing where the market is already commoditised',
        reflectionOnly: true,
      },
    ],
    reflectionPrompts: [
      'Which part of your chain is genuinely differentiating today, and how long might that last?',
      'What evidence would make you abandon the product direction?',
    ],
    sampleSolution: {
      explanation:
        'This answer rents model access, treats completion as a commodity, and differentiates on codebase context and safety checks inside the review workflow.',
      build: solution(
        `title AI for code review, 2024
anchor Software Developer [0.96, 0.30]
component Ship Correct Changes Faster [0.88, 0.32]
component Editor and Review Integration [0.78, 0.55]
component Code Suggestions [0.68, 0.72]
component Codebase Context Retrieval [0.58, 0.38]
component Evaluation and Guardrails [0.50, 0.30]
component Foundation Model API [0.38, 0.72]
component Source Repository [0.30, 0.86]
component GPU Compute [0.15, 0.82]
Software Developer->Ship Correct Changes Faster
Ship Correct Changes Faster->Editor and Review Integration
Editor and Review Integration->Code Suggestions
Editor and Review Integration->Evaluation and Guardrails
Code Suggestions->Codebase Context Retrieval
Code Suggestions->Foundation Model API
Codebase Context Retrieval->Source Repository
Evaluation and Guardrails->Source Repository
Foundation Model API->GPU Compute`,
        (map, id) => {
          map.analysis.evidence.push({
            id: 'case-5-evidence',
            claim:
              'In a randomised experiment, developers with GitHub Copilot finished one task (an HTTP server in JavaScript) 55.8% faster than a control group. Code quality and long-term maintenance were not measured.',
            sourceLabel: 'Peng et al., 2023 (arXiv:2302.06590)',
            sourceUrl: 'https://arxiv.org/abs/2302.06590',
            confidence: 'medium',
            observedAt: '2023-02-13',
          });
          map.analysis.climate.push({
            id: 'case-5-climate',
            catalogId: 'cp-002',
            appliesToIds: [id('Code Suggestions'), id('Foundation Model API')],
            state: 'applies',
            rationale:
              'Many vendors now offer comparable completion and model access, often bundled for free; the proven speed benefit attracts more competitors, not fewer.',
            evidenceIds: ['case-5-evidence'],
            confidence: 'high',
          });
          map.analysis.doctrine.push({
            id: 'case-5-doctrine',
            catalogId: 'dc-205',
            appliesToIds: [id('Ship Correct Changes Faster')],
            state: 'applies',
            rationale:
              'The need is correct changes shipped sooner, not more generated code; the pilot measures review time and escaped defects, not suggestion counts.',
            evidenceIds: [],
            confidence: 'medium',
            capabilityState: 'emerging',
          });
          map.analysis.gameplay.push({
            id: 'case-5-gameplay',
            catalogId: 'gp-003',
            appliesToIds: [id('Codebase Context Retrieval'), id('Evaluation and Guardrails')],
            state: 'considering',
            rationale:
              'Compete where the market is not yet commoditised: suggestions that understand this codebase and are checked before a reviewer sees them, while renting the model.',
            evidenceIds: ['case-5-evidence'],
            confidence: 'medium',
            category: 'user-perception',
            intendedEffect: 'Cut review time without increasing defects that reach production.',
            leadingSignals: [
              'Median time from pull request to approval falls by 20% in pilot teams',
            ],
            risks: ['Reviewers may over-trust plausible but wrong suggestions'],
            ethicalNotes:
              'Do not use individual acceptance rates as performance measures for developers.',
            stopConditions: [
              'Escaped defects or reverted changes rise above the pre-pilot baseline',
            ],
            humanReviewed: true,
          });
        },
      ),
    },
  },
  reflectionPrompts: [
    'How would this map change if a model provider launched its own review product?',
    'Which measure protects users from optimising only for speed?',
  ],
  conceptLinks: REFERENCE_LINKS,
};

// ---------------------------------------------------------------------------
// 6. Capstone: the CrowdStrike outage, July 2024
// ---------------------------------------------------------------------------

const crowdstrikeCapstone: LearningModule = {
  id: 'case-crowdstrike-outage-capstone',
  index: 14,
  title: 'Capstone: the day 8.5 million PCs stopped',
  tagline: 'The CrowdStrike outage, July 2024: build a defensible map from a brief, on your own.',
  conceptIds: ['independent-mapping', 'value-chain', 'evolution', 'movement'],
  caseStudy: { number: 6, guidance: 'Independent', estimatedMinutes: 50, industry: 'IT' },
  published: true,
  meta: caseMeta(
    {
      label:
        'CrowdStrike — Preliminary Post Incident Review and External Technical Root Cause Analysis, Channel File 291 (July–August 2024)',
    },
    {
      label:
        'Microsoft — Helping our customers through the CrowdStrike outage (20 July 2024), the 8.5 million device estimate',
    },
  ),
  explanation: `
## What happened

On **19 July 2024**, at 04:09 UTC, the security company **CrowdStrike** pushed a routine content update — a configuration file known as *Channel File 291* — to its Falcon endpoint-security sensor on Windows computers. The sensor runs deep inside the operating system so it can stop attacks. The update triggered a fault in that code, and every Windows machine that received it crashed to a blue screen, then crashed again on every restart.

CrowdStrike reverted the file **78 minutes later**, but machines that had already crashed could not download the fix. Each one had to be repaired **by hand**: boot into safe mode, delete the file, restart — and on machines with disk encryption, first type in a long recovery key, which itself had to be found somewhere that still worked. Microsoft estimated that about **8.5 million** Windows devices were affected: less than one percent of all Windows machines, but concentrated in large organisations that run the same security tooling everywhere.

Airlines grounded flights, hospitals postponed procedures, banks and payment systems failed, and broadcasters went off air. Most organisations recovered within a day or two. Some took much longer: Delta Air Lines cancelled thousands of flights over several days, largely because its **crew-tracking and scheduling** systems could not keep up with the disruption once the machines were back.

Afterwards CrowdStrike committed to staged rollouts of content updates and to giving customers control over when updates arrive.

## Why this is the capstone

The outage was not caused by an attack or by a rare piece of technology. It came from a **commodity** that everyone depends on and nobody sees — and the recovery depended on capabilities most organisations had never mapped: recovery keys, hands-on technicians, and systems that reschedule people.

## The brief

You are the head of **operational resilience at an airline**, a week after the outage. The board asks: *what actually failed, and what should we change?* Build the map yourself. Choose the anchor and its need, the components and their positions, at least two uncertainties, and one plausible movement. There is no starter map, and the checks only test structure; the quality of your judgement is yours to defend.
`,
  examples: [
    {
      id: 'hospital-slice',
      title: 'A different slice: one hospital ward on 19 July',
      description:
        'One possible way to see the same event from a ward nurse’s perspective. Your airline map will need a different anchor, scope and decomposition.',
      owmSource: `title Hospital ward on 19 July 2024

anchor Ward Nurse [0.96, 0.30]
component Safe Patient Care [0.88, 0.34]
component Electronic Patient Records [0.74, 0.62]
component Paper Fallback Procedures [0.70, 0.40]
component Windows Workstations [0.46, 0.88]
component Endpoint Security Agent [0.40, 0.72]
component Vendor Content Updates [0.24, 0.48]

Ward Nurse->Safe Patient Care
Safe Patient Care->Electronic Patient Records
Safe Patient Care->Paper Fallback Procedures
Electronic Patient Records->Windows Workstations
Windows Workstations->Endpoint Security Agent
Endpoint Security Agent->Vendor Content Updates`,
      annotations: [
        'The security agent is invisible to the nurse but sits under every workstation.',
        'Paper fallback is a separate branch — the only one that kept working.',
        'Content updates arrive many times a day; how they are rolled out is a practice, not a product.',
      ],
    },
  ],
  challenge: {
    id: 'challenge-case-crowdstrike-outage-capstone',
    version: 1,
    title: 'Map what failed, and what to change',
    objective:
      'Independently create and justify a complete Wardley Map of the airline’s exposure to the outage and its recovery.',
    conceptIds: ['independent-mapping', 'anchor', 'dependency', 'evolution', 'annotation'],
    instructions: [
      {
        id: 's1',
        instruction:
          'Choose the primary user and write their need. Decide the scope: flights, crews, passengers, recovery — what is in, what is out?',
      },
      {
        id: 's2',
        instruction:
          'Build the chain from the need down to the operating system, the security agent and its updates. Include the recovery capabilities, not only what failed.',
      },
      {
        id: 's3',
        instruction:
          'Place every component by market maturity, describe the judgements another person would question, and add at least two notes for uncertainties.',
      },
      {
        id: 's4',
        instruction:
          'Draw one plausible movement with a rationale, run the checks, then challenge your own map with the rubric.',
      },
    ],
    validators: [
      {
        id: 'v1-anchor',
        kind: 'has-anchor',
        minCount: 1,
        description: 'The map has a primary user or stakeholder',
        rationale: 'The capstone needs an explicit perspective and purpose.',
      },
      {
        id: 'v2-need',
        kind: 'anchor-has-description',
        description: 'The anchor’s description states the need',
        rationale:
          'A precise need keeps the map about keeping people moving, not about a security product.',
      },
      {
        id: 'v3-components',
        kind: 'has-component',
        minCount: 8,
        description: 'The landscape has at least eight components',
        rationale:
          'Both what failed and what recovered need to be visible for a useful conversation.',
      },
      {
        id: 'v4-dependencies',
        kind: 'has-dependency',
        minCount: 8,
        description: 'The map has at least eight dependencies',
        rationale: 'The relationships show how one update reached flights, crews and passengers.',
      },
      {
        id: 'v5-connected',
        kind: 'is-connected',
        description: 'Every component is connected to the user’s value chain',
        rationale:
          'Anything disconnected either lacks a reason to be in scope or needs an explicit relationship.',
      },
      {
        id: 'v6-stages',
        kind: 'multi-stage',
        description: 'Components span multiple evolution stages',
        rationale: 'Different maturity should lead to different management and sourcing choices.',
      },
      {
        id: 'v7-description',
        kind: 'component-has-description',
        description: 'At least one component records mapping rationale',
        rationale: 'A defensible map exposes important judgements so others can challenge them.',
      },
      {
        id: 'v8-notes',
        kind: 'has-annotation',
        minCount: 2,
        description: 'At least two uncertainties or observations are recorded',
        rationale: 'Maps are learning tools; important unknowns should stay visible.',
      },
      {
        id: 'v9-movement',
        kind: 'has-evolution-movement',
        minCount: 1,
        description: 'The map proposes at least one movement',
        rationale: 'A movement turns the post-mortem into a strategic conversation.',
      },
      {
        id: 'v10-rationale',
        kind: 'evolution-has-rationale',
        description: 'The proposed movement explains why',
        rationale: 'A rationale makes the movement falsifiable rather than aspirational.',
      },
    ],
    hints: [
      {
        level: 1,
        text: 'Start from what the airline must keep doing — flying passengers with legal, rested crews — not from the security product.',
      },
      {
        level: 2,
        text: 'Look for two branches: the operations that stopped (check-in, crew scheduling) and the recovery that restarted them (technicians, recovery keys).',
      },
      {
        level: 3,
        text: 'Ask which components are commodities you can’t avoid, and which practices — how updates are rolled out, how recovery is rehearsed — are still custom and could change.',
      },
    ],
    rubric: [
      {
        id: 'r1',
        description:
          'The scope is narrow enough to discuss but broad enough to show both failure and recovery',
        reflectionOnly: true,
      },
      {
        id: 'r2',
        description: 'Component names describe capabilities rather than vendor products',
        reflectionOnly: true,
      },
      {
        id: 'r3',
        description: 'Evolution positions reflect market maturity rather than how much it hurt',
        reflectionOnly: true,
      },
      {
        id: 'r4',
        description: 'The movement names an observable signal or assumption',
        reflectionOnly: true,
      },
      {
        id: 'r5',
        description: 'You could defend the map to a board member who disagrees with it',
        reflectionOnly: true,
      },
    ],
    reflectionPrompts: [
      'Which judgement on your map are you least sure about, and what evidence would settle it?',
      'What did you deliberately leave outside the map’s boundary?',
      'What is the first decision this map should trigger?',
    ],
    sampleSolution: {
      explanation:
        'One defensible decomposition: operations on one branch, recovery on another, both resting on a commodity platform whose update practice is still custom. A different anchor or boundary can be equally valid if the reasoning is explicit.',
      build: solution(
        `title Airline exposure to the July 2024 outage
anchor Operations Controller [0.96, 0.30]
component Flights Operating Safely on Schedule [0.88, 0.34]
component Check-in and Boarding [0.78, 0.64]
component Crew Scheduling and Tracking [0.72, 0.36]
component Device Recovery Capability [0.62, 0.26]
component Disk Encryption Key Management [0.44, 0.72]
component Windows Workstations and Servers [0.40, 0.88]
component Endpoint Security Agent [0.32, 0.74]
component Vendor Content Updates [0.22, 0.44]
component Data Centre and Cloud Infrastructure [0.10, 0.92]
Operations Controller->Flights Operating Safely on Schedule
Flights Operating Safely on Schedule->Check-in and Boarding
Flights Operating Safely on Schedule->Crew Scheduling and Tracking
Flights Operating Safely on Schedule->Device Recovery Capability
Check-in and Boarding->Windows Workstations and Servers
Crew Scheduling and Tracking->Windows Workstations and Servers
Device Recovery Capability->Disk Encryption Key Management
Device Recovery Capability->Windows Workstations and Servers
Windows Workstations and Servers->Endpoint Security Agent
Windows Workstations and Servers->Data Centre and Cloud Infrastructure
Endpoint Security Agent->Vendor Content Updates
evolve Vendor Content Updates 0.70`,
        (map, id) => {
          map.elements.find((e) => e.id === id('Operations Controller'))!.description =
            'Needs aircraft, crews and passengers moving safely and legally — and, when systems fail, a fast, predictable return to the schedule.';
          map.elements.find((e) => e.id === id('Device Recovery Capability'))!.description =
            'Custom and barely practised: hands-on technicians, safe-mode procedures and access to recovery keys. It decided how long the outage lasted.';
          map.elements.find((e) => e.id === id('Endpoint Security Agent'))!.description =
            'A mature product, installed on every machine with deep access to the operating system — so one faulty update reaches everything at once.';
          map.evolutions.find((m) => m.elementId === id('Vendor Content Updates'))!.rationale =
            'After the outage, staged rollouts and customer control over update timing are becoming an expected standard practice rather than each vendor’s own choice.';
          map.annotations.push(
            {
              id: 'case-6-note-1',
              text: 'Uncertainty: where are recovery keys stored, and do they depend on machines that may be down?',
              x: 0.56,
              y: 0.56,
              number: 1,
            },
            {
              id: 'case-6-note-2',
              text: 'Observation: crew scheduling, not the crashed PCs, set the length of the disruption.',
              x: 0.4,
              y: 0.8,
              number: 2,
            },
          );
        },
      ),
    },
  },
  reflectionPrompts: [
    'Which part of making this map can you now repeat for your own organisation?',
    'Who should challenge your map before it reaches a decision?',
  ],
  conceptLinks: REFERENCE_LINKS,
};

export const IT_CASE_STUDIES: LearningModule[] = [
  s3StatusPage,
  netflixCloud,
  orchestrationWars,
  cobolUnemployment,
  aiCodingAssistants,
  crowdstrikeCapstone,
];
