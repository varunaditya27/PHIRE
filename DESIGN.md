# DESIGN.md

# PHIRE
## Frontend Design Constitution

> **This file is the single source of truth for frontend design.**
>
> Every AI coding agent and every developer working on the frontend MUST read this file before creating or modifying UI.
>
> Do not invent a second visual language.
>
> Do not fall back to component-library defaults.
>
> Do not interpret "premium", "modern", or "beautiful" as permission to improvise.
>
> **If a design decision is not defined here, choose the option that best preserves the principles in this document.**

---

# 00. DESIGN NORTH STAR

The product should feel like it was designed by a small, exceptionally good product-design team — one that has spent time in a hospital waiting room, not one that has spent time on Dribbble.

It should feel:

- premium
- calm
- intelligent
- human
- trustworthy
- purposeful
- editorial
- tactile
- clinically credible
- quietly distinctive

It should **not** feel:

- futuristic for the sake of being futuristic
- like an AI demo
- like a SaaS landing-page template
- like a dashboard template
- like a shadcn showcase
- like a Dribbble concept that nobody could actually use
- like a hospital portal from 2009
- like a startup pitch deck converted into HTML
- like a diagnosis is being handed down

### The governing principle

**The interface is a tool for a person reasoning about their own health.**

PHIRE's users are not clinicians reading a chart. They are:

- someone trying to understand what their last few months of labs, symptoms, and notes actually mean
- someone tracking fitness and nutrition and wanting recommendations grounded in their own data
- someone anxious about a result who needs calm, evidence-backed context — not alarm, and not false reassurance

Their attention is valuable, and their trust is fragile.

Do not spend either on decoration. Every screen should make it obvious that PHIRE is careful, not clever.

---

# 01. THE DESIGN LANGUAGE

## The Cyanotype

A cyanotype is a print made with light on paper coated in Prussian blue: the
process behind botanical plates and blueprints. The same pigment is a pathology
stain (Perls' Prussian blue shows iron in tissue). In both, nothing is drawn by
hand; the blue only makes what is there visible.

PHIRE does the same with a health record. The interface is made of the parts of a print:

- **Paper** is the page: names, figures, tables and everything the person reads or types.
- **The print** is whatever PHIRE has drawn from the record: the top of each page, the
  timeline's chart, a record's contact strip. Deep blue, hand-brushed, uneven in tone.
- **Exposure** is evidence. In a print, a lab's range is the part the light reached; on
  paper, a cited sentence or a matched word takes the blue.
- **A white slip** is detail laid on top: the readings behind a row, the contents of a record.
- **One red mark**, small, like a stamp on a plate. It points at a record, at the page
  you are on, or at something that needs you.

Each page has its own plate: a heart for the timeline, lungs for Ask, a kidney for Records,
a retina for Evidence. They are vessel trees grown by our own program
(`docs/brand/make/`), not stock art, and not diagrams: they are decoration and hidden
from screen readers.

(Logo, colour names and voice: [docs/BRAND.md](docs/BRAND.md).)

The second idea is **one time axis**. A health record is a set of things that
happened at the same time as other things. The timeline puts every result,
medication and condition on the same axis, so a statin and the LDL it moved are
read together. (The precedent is Powsner and Tufte's graphical summary of
patient status, not the analytics dashboard.)

### Three qualities must coexist

### 1. Human

Use plain language. Name things the way a patient would ("Blood sugar", "Kidney and salts"), not the way a lab or a pipeline does.

### 2. Precise

Every row, axis and table sits on one grid. Dates, units and ranges are always shown. Sloppy layout reads as sloppy reasoning.

### 3. Alive

The interface answers the person's hand: a crosshair that settles on real dates, figures that roll when they change, blue taking to the paper when evidence lands. Never urgent, never alarmed.

**Warmth must never soften into false certainty, and precision must never harden into clinical detachment.**

---

# 02. ANTI-AI-SLOP PRINCIPLE

## AI must not be allowed to choose the aesthetic by default.

The following patterns are common enough to be recognizable as AI-generated when combined:

- purple/blue gradient backgrounds
- dark backgrounds with neon accents
- emerald-on-black "AI" interfaces
- giant centered hero sections
- pill-shaped eyebrow labels
- oversized gradient headings
- three identical feature cards
- bento grids used without information-architecture justification
- glassmorphism
- floating translucent cards
- radial gradient blobs
- dot-grid backgrounds
- decorative noise
- excessive blur
- excessive glow
- giant rounded cards
- every element inside a card
- colored left borders on cards
- excessive pills
- excessive badges
- emoji as interface decoration
- sparkle icons representing generic AI
- animated arrows pointing toward CTAs
- generic dashboard metric cards
- fake testimonials
- fake user avatars
- fake company logos
- fake activity feeds
- fake data
- generic "AI-powered" marketing copy
- "It's not X. It's Y." copy
- "Unlock", "Empower", "Transform", "Seamlessly", "Revolutionize"
- Inter/Roboto/Geist as an automatic choice
- excessive scroll-triggered fade-up animations
- random parallax
- animated background particles
- terminal windows used as decoration
- 3D objects without product meaning
- "premium" achieved through more shadows
- "modern" achieved through more rounded corners
- red/yellow/green traffic-light coloring applied to health data without clinical basis
- confidence expressed only as a percentage with no explanation

These are **warning signs, not isolated sins**.

A rounded card can be excellent.

A gradient can be excellent.

A glass surface can be excellent.

Animation can be excellent.

The question is:

> **Why is it here?**

If the answer is merely:

> "It looks modern."

remove it.

---

# 03. PURPOSE GATE

Every non-trivial visual technique must have a reason.

Before introducing a visual treatment, determine which of these it serves:

1. hierarchy
2. grouping
3. navigation
4. comprehension
5. feedback
6. emphasis
7. interaction
8. orientation
9. trust
10. emotional context
11. accessibility

If it serves none of them, do not introduce it.

### Example

Bad:

> Add a gradient to make the timeline feel premium.

Good:

> Use a very subtle tonal shift to visually separate a claim's stated conclusion from the evidence supporting it.

The second has a design reason.

---

# 04. VISUAL PERSONALITY

The product should have a recognizable visual fingerprint.

It should not depend on:

- gradients
- shadows
- glass
- giant typography
- animation
- trendy components

to establish personality.

Personality comes primarily from:

- typography
- proportion
- color restraint
- editorial composition
- information hierarchy
- how evidence and confidence are shown
- micro-interactions
- content language
- carefully chosen details

---

# 05. COLOR SYSTEM

`frontend/app/globals.css` holds the values, with a dark counterpart for each.

```css
:root {
  --ground: #e3edf2;       /* paper, with a cotton grain */
  --surface: #fcfdfd;      /* a slip laid on it: details, inputs, dialogs, notices */
  --line: rgb(62 118 154 / 0.26);   /* translucent, so one rule crosses paper and print */

  --ink: #08243d;
  --ink-muted: #3f5e75;
  --stain: #0b4f88;        /* the name of a source */
  --stain-soft: #b9d9ea;   /* a citation's wash, a matched word */
  --mark: #b02213;         /* the one warm colour */

  --print-deep: #052341;   /* where the emulsion pooled: edges, corners */
  --print: #0b3a66;
  --print-thin: #1a68a4;   /* where it ran thin: the middle, near the light */
}
```

`.print` turns every token over (pale ink, light ranges, `#ffb3a0` for the mark), so a
component is written once and works on either. The dark theme uses the same values on a
darkened page (`#071d33`), so the prints are the brightest thing in the room.

### Depth comes from tone and overlap

The blues run from nearly black to nearly white, and every print carries emulsion texture
and a brushed edge. Layers are real ones: paper, print, slip. `--lift` is the only shadow
and belongs to slips. No glows, no glass, no gradient that isn't emulsion or exposure.

### Loud at the threshold, quiet where people read

The spectacle belongs to moments with nothing to read in them: the cover, the top of a page, an empty timeline, dropping a
file. Behind data it steps back.

- Full emulsion (`exposure`) is for the top of a page and the cover. Under data use `strip`, `sheet` or `emulsion`, which even it out.
- One plate per page, on the side away from the logo. Never two.
- Things rest at half strength and come up when used: a range lights fully for the row under the pointer, a record's
  contact strip is pencilled on the paper until the record is reached for, a record's mark on the axis turns red when its date is.
- Readings are always the brightest thing in a print.
- The cover develops once, the first time PHIRE is opened on a computer. After that it is simply there.
- On a phone a whole group is one print, not a stripe per row.

### Exposure means evidence

`--stain-soft` marks what traces back to a source. Do not use it for a button, a heading,
a decoration or a mood. How strong a match is, is shown on a **step wedge**: ten tones from
pale to deep, filled as far as the score goes.

### Red is small

`--mark` is the only warm colour, and it is never an area larger than a button.
It points at a record, at the current page, or at something that needs the
person: a missing date, a record that couldn't be read, a deletion. If two things
near each other are red, one of them shouldn't be.

### Health-semantic color (critical rule)

No green, amber or red on a health value. PHIRE does not triage. A value outside
its range is shown by *position*, outside the exposed band, and by the lab's own
printed flag as a word. `--mark` never touches a reading, its dot or its flag.

---

# 06. COLOR PROHIBITIONS

Do not use as default visual identity:

- purple gradients
- blue-purple gradients
- neon green
- neon cyan
- neon pink
- rainbow gradients
- fluorescent backgrounds
- black + purple
- black + electric blue
- black + emerald glow
- pastel rainbow dashboards
- the generic "digital health" teal-and-white palette
- navy with electric blue, or indigo with violet

A domain-specific problem may require a different semantic color.

If it does, preserve the single-pigment foundation, and preserve the rule in §05 that color never implies a diagnosis and that neither the wash nor the red mark is a general-use accent.

---

# 07. TYPOGRAPHY

Two families, both committed to `frontend/app/fonts/` so that neither the build
nor the browser asks another server for them.

## Ysabeau Office

Display: page titles, panel names, questions, figures. A Garamond skeleton with
the serifs taken off: calm and formal without looking clinical. Its figures are
lining and tabular, so a column of results lines up. Use it at 20px and above.

## Atkinson Hyperlegible Next

Everything else: interface, body, tables, small print. It was drawn by the
Braille Institute so that characters can't be mistaken for each other (1 l I,
0 O, 5 S), which matters when the characters are a dose or a result.

There is no monospace and no serif. Tables use tabular figures.

---

# 08. TYPE SCALE

```text
Page names    36 / 42   Ysabeau (28 below 1024px)
Verdict       36 / 42   Ysabeau
Figure        28 / 34   Ysabeau
Panel         22 / 28   Ysabeau
Answer        19 / 30   Atkinson
Body          17 / 26   Atkinson
Small         15 / 22   Atkinson
Micro         13 / 18   Atkinson
```

Nothing is set smaller than 13px. No all-caps labels. Use weight, size, spacing and position for hierarchy.

---

# 09. TYPOGRAPHIC CHARACTER

Avoid:

```text
EVERYTHING IN UPPERCASE
```

Avoid:

```text
tiny eyebrow
BIG GRADIENT HEADING
```

Avoid highlighting random words in another color merely for visual interest.

Avoid decorative quotation marks.

Avoid unnecessary italics.

Avoid excessive font-weight variation.

### Preferred hierarchy

```text
Title
Supporting explanation

Section
Supporting context

Content
Metadata
```

Hierarchy should emerge naturally.

---

# 10. SPACING SYSTEM

Base unit:

```text
4px
```

Preferred values:

```text
4
8
12
16
20
24
32
40
48
64
80
96
128
```

Do not introduce arbitrary spacing values without an optical reason.

### Density

The interface should feel **comfortable, not sparse**.

Do not create enormous empty regions to imitate luxury websites.

Do not compress a timeline or evidence list merely to fit more content — a health record is read carefully, not skimmed like a feed.

Density should follow the task.

---

# 11. GRID

Use a consistent grid.

Desktop:

- 12-column conceptual grid
- generous outer margins
- strong alignment
- deliberate column relationships

Tablet:

- 8-column conceptual grid

Mobile:

- 4-column conceptual grid

The exact CSS implementation may differ.

The visual principle must remain:

> **Everything should appear to belong to the same coordinate system.**

Misalignment should be intentional, not accidental.

---

# 12. LAYOUT PHILOSOPHY

Prefer **hierarchical composition** over repetitive component grids.

Do not default to:

```text
┌────────┐ ┌────────┐ ┌────────┐
│ CARD   │ │ CARD   │ │ CARD   │
└────────┘ └────────┘ └────────┘
```

Instead ask:

> What is the most important thing on this screen?

Then give it the strongest spatial position.

A screen should have:

- primary information
- secondary information
- supporting information

not twelve equally important boxes, and not six metric tiles competing for the same attention a lab result deserves.

---

# 13. APPLICATION SHELL

```text
┌────────────────────────────────────────────────────────────┐
│ PHIRE       Timeline  Ask  Records  Evidence         theme │  band (dark)
│                    the page's controls                     │
├────────────────────────────────────────────────────────────┤
│ when         what                              where from  │  ground (light)
└────────────────────────────────────────────────────────────┘
```

### The spine

Every page uses the same three columns (`spine` in `globals.css`): **when**, **what**, **where it comes from**. A date, a
result, its value; a time, an answer, its sources; a match, a passage, its document. Nothing in the content starts at a fourth
place.

### The header

The page names are centred in the window, with the page's controls centred under them. They are the navigation *and* the title. They are set at display size, so no page repeats its own name underneath.
The current one is dark and underlined by the red mark; the others are faint and darken on hover. The mark travels between
them on a page change. The logo and the names share a baseline.

The header has 40px of air above it that scrolls away; the 64px row stays, and on the timeline the axis stays under it. At the top of
a page the header is clear and the page's plate shows through it; once that has scrolled away it takes a print of its own.

On a phone the names become a bar at the bottom, with icons and labels in reach of a thumb, and the page shows its title.

---

### The chart hangs from the ruler

The timeline's chart is one print, let down from the time axis to the last row. Names are on the paper to its left and figures
to its right. Opening a row makes its part of the print taller and lays a slip with every reading over it. On a phone each group
is one print, from one side of the screen to the other.

### Opening PHIRE

The first page of a tab is the cover: the coated paper is still yellow-green, water runs down it, and the heart comes up blue.
**Open** folds the sheet up into the header. It asks for no password, because the backend has no accounts
(`docs/BACKLOG.md`), and a field that protected nothing would be a lie. When accounts exist, they go here (`components/door.tsx`).

---

# 14. PAGE HEADER

Application pages should generally establish context immediately.

Preferred:

```text
Page title
Short contextual explanation

[Primary action]   [Secondary action]
```

Do not automatically add:

```text
[SMALL PILL]

A MASSIVE MARKETING HEADLINE

"Revolutionize your health journey..."
```

PHIRE is an application people return to, not a landing page trying to convert them.

---

# 15. CARDS

Cards are optional containers.

They are not the fundamental building block of the entire UI.

Use a card when content needs:

- grouping
- separation
- independent interaction
- elevation
- movable/sortable behavior

Do not use a card simply because the content exists. A single claim with its evidence is often better as a structured block within a flowing record than as an isolated card.

PHIRE currently has none. Lists are rows between hairlines; a row that opens takes `--surface` as its background.

### Radius system

```text
4px   → controls, dialogs, an opened row
0     → everything else
```

Do not use 24px, 32px, or 40px radii as a default.

Do not make every element pill-shaped.

---

# 16. DEPTH

Use borders before shadows.

The default interface should feel mostly flat with subtle physical separation.

### Shadow usage

Shadows are reserved for:

- floating menus
- dialogs
- popovers
- elevated temporary surfaces
- drag interactions

Avoid shadows on every card.

Avoid giant diffuse shadows.

Avoid:

```text
0 20px 60px rgba(...)
```

as a universal "premium" effect.

---

# 17. SURFACES

Surfaces should feel related.

Use tonal differences rather than dramatic effects.

Preferred:

```text
Canvas
  ↓
Surface
  ↓
Raised surface
  ↓
Temporary elevation
```

Do not create ten visually different surface treatments.

Do not make every panel look like frosted glass.

---

# 18. GLASSMORPHISM

Glass is not part of the default visual language.

It may only be used where translucency communicates actual spatial layering.

Examples:

- floating navigation over an image
- temporary overlay
- media controls

If used:

- keep blur restrained
- preserve contrast
- preserve readability
- do not combine with glowing borders
- do not combine with neon gradients

---

# 19. BUTTONS

Buttons must establish hierarchy.

### Primary

One dominant action within a context.

### Secondary

Supporting action.

### Tertiary

Low-emphasis action.

### Destructive

Explicitly destructive (e.g. deleting a record, revoking local data).

Button styling must communicate this hierarchy.

Do not make every button visually loud.

Do not make every button pill-shaped.

### Interaction

Buttons should respond through:

- subtle color transition
- small tonal shift
- pressed state
- focus state

Do not animate buttons with unnecessary movement.

---

# 20. FORMS

Forms must optimize completion — and in PHIRE, most forms are a person entering personal health information, so they must also optimize for feeling safe to fill in.

Every field should have:

- visible label
- appropriate input type
- useful default where safe
- clear validation
- understandable error message
- keyboard accessibility

Do not hide important instructions in tooltips.

Do not use placeholder text as the only label.

Do not create multi-step forms unless the complexity genuinely requires them.

Group fields by the user's mental model (e.g. "medications" and "symptoms" as separate groups, not one undifferentiated list).

Where a field touches sensitive health data, state briefly and plainly that it stays local — do not bury that behind a settings page.

---

# 21. TABLES

PHIRE will often need dense information: lab panels, medication lists, claim/evidence pairs, longitudinal metrics.

Tables are preferred when users need to:

- compare records across visits
- sort
- filter
- scan
- identify exceptions (an out-of-range value, a contradicted claim)
- perform bulk operations

Do not replace a useful table with cards merely because cards look modern.

### Table design

Use:

- strong column alignment
- restrained borders
- readable row height
- meaningful status treatment
- hover feedback
- clear selected state

Avoid excessive zebra striping.

Avoid colored rows.

Avoid turning every cell into a badge.

---

# 22. DATA VISUALIZATION

Charts exist to answer questions.

Every visualization must communicate something meaningful — in PHIRE, usually something about change over time, since longitudinal trend is the whole point of the health record.

Before adding a chart, ask:

> What decision or understanding does this chart help someone reach?

If there is no answer, remove it.

### Preferred forms

```text
Change over time (vitals, labs, weight, fitness) → line
Comparison across categories                     → bar
Composition (macro breakdown, symptom categories) → stacked bar
Exact values                                      → table
Progress toward a goal                            → bar / progress
Sequence of events (visits, claims, interventions) → timeline
```

Avoid decorative charts.

Avoid charts merely because the dashboard feels empty.

Avoid donut charts unless the proportion itself matters.

Every chart plotting a health metric must make the data's source and time range legible — a trend line with no dates and no provenance is not trustworthy in this product.

### Nobody should have to work it out

A person reads a result to learn one thing: is it where the lab expects it? The page says so before it shows how.

- **In words first.** The Timeline opens with one sentence: how many latest results are in range, and which aren't. Every row says "In range" or "2 above range". How it has changed is the first thing in the opened row.
- **Distance, not judgement.** The words repeat the printed range and measure the gap. Never "slightly", "good" or "worrying": half a unit is nothing for glucose and a lot for potassium.
- **Limits are labelled on the chart.** The number sits at the edge of the band it belongs to. A marker that needs explaining is in the key at the top.
- **The lab's flag stands as the lab's.** If it disagrees with the printed range, the row says "Flagged high by the lab".
- **Say what the test is.** An opened row starts with one plain line from `lib/glossary.ts`. It defines the test and never interprets the result.
- **No made-up certainty.** Evidence scores blend several signals and are not probabilities. They read "Strong", "Fair" or "Weak". An answer mentions support only when it is less than strong, and a contradicted statement gets no score.
- **A flat line looks flat.** Without a range to give scale, small changes are not stretched to fill the row.
- **Once, in one place.** A closed row holds a name, a chart, a value and one line about it. A range that is drawn isn't also written; a filter for two results that are already named isn't shown. Before adding a line, take one out or put it in the opened row.
- **Room to breathe.** Rows are 8rem tall, groups 5rem apart. When something doesn't fit, it goes a level down; the spacing doesn't shrink.
- **Checkable, and correctable.** Every result leads to the record it came from, shown beside what was read. A corrected value always says so, with what was first read, here and on the doctor's summary.
- **Nothing moves under the pointer.** Rows keep their height on every date.

Grounds: numbers set against a visual range are understood better than numbers in a table, and cause less needless alarm ([van der Mee et al., JMIR 2024](https://www.jmir.org/2024/1/e53993); [Zikmund-Fisher et al., JAMIA 2017](https://iro.uiowa.edu/esploro/outputs/journalArticle/Graphics-help-patients-distinguish-between-urgent/9984094506702771)).

---

# 23. METRICS

Metrics should tell a story.

Do not create a row of six cards containing:

```text
TOTAL
VISITS
CLAIMS
ACTIVE
STREAK
SCORE
```

unless those metrics genuinely represent what the user came to understand.

Prefer:

```text
Primary outcome
Current value
Change
Context
```

For example:

```text
Resting heart rate

62 bpm

↓ 4 from last month, consistent with increased cardio activity
```

The metric should answer:

> So what?

not just report a number stripped of meaning.

---

# 24. MAPS

Maps are not part of PHIRE's core workflow and should not be introduced by default.

If a future feature genuinely requires geography (e.g. locating in-network providers), a map is allowed only when it provides:

- clear legend
- meaningful markers
- useful interaction
- accessible alternatives
- contextual data

A map should never become a screenshot with pins sprinkled on it, and never a substitute for a list a user could actually act on.

---

# 25. ICONOGRAPHY

Use one coherent icon family.

Icons should clarify meaning.

They should not decorate every line of content, and they should never imply clinical severity (no ambulance icons, no heart-attack pictograms) beyond what the underlying data actually supports.

### Important rule

Do not automatically use Lucide simply because it is installed.

The icon set must visually fit the product.

If Lucide is used, customize its:

- stroke width
- size
- alignment
- color

consistently.

Do not combine multiple icon families casually.

---

# 26. EMOJI

Emoji are not interface decoration.

Do not use emoji:

- beside every heading
- inside buttons
- as fake illustrations
- as navigation icons
- as status indicators
- as a substitute for clinical nuance ("🎉 great numbers!")

Emoji may appear in genuine user-generated content (e.g. a note a user writes themselves).

---

# 27. IMAGERY

Imagery must contribute meaning.

Preferred:

- real anatomy/data diagrams where they aid comprehension
- authentic charts and timelines
- typography-led composition
- documentary-style photography if used at all (never staged "patient" photos)

Avoid:

- generic smiling stock photos of "healthy people"
- fake testimonials
- AI-generated people pretending to be patients or clinicians
- random abstract illustrations
- generic 3D blobs
- stethoscope/DNA-helix/heartbeat-line clichés used as decoration

If real imagery is unavailable, use typography, diagrams, or data instead of fake authenticity.

---

# 28. MOTION LANGUAGE

Three moves, each tied to a meaning. Everything that moves is one of them.

| Move | Meaning | Where |
|---|---|---|
| **Travel** | something you already see goes somewhere | the nav mark, the header's height, the range glide, a question becoming the heading of its answer |
| **Stain** | evidence attaches | citations washing in under a sentence, matched words, a record that has just been read, dropping a file |
| **Press** | a control answers the hand | buttons sinking, figures rolling, ticks drawing, chevrons turning |

```text
--quick   130ms   hover, press, what is leaving
--settle  240ms   what is arriving or changing in place
--travel  420ms   anything that crosses the screen
```

The one longer movement is the timeline's opening sweep (1.1s, once per visit):
time runs from the oldest record to the newest and every row fills in step.

The tokens and utilities are in `globals.css`. Add to them; do not write one-off
durations in a component. `prefers-reduced-motion` turns all of it off.

Never bouncy, floaty or theatrical, and never anything that could read as an alarm.

---

# 29. MOTION PRINCIPLES

Animate:

- state changes
- navigation
- expansion
- selection
- confirmation
- meaningful data transitions
- spatial movement

Do not animate:

- everything entering the viewport
- decorative blobs
- backgrounds
- random icons
- entire pages without reason
- every card on initial load
- a flagged or out-of-range value with pulsing/attention-grabbing motion — surface it clearly through layout and language instead, never through motion designed to alarm

### Forbidden default

Do not generate:

```text
opacity: 0
transform: translateY(20px)

then stagger every element
```

as the automatic page-entry animation.

This is one of the strongest AI-generated UI fingerprints.

---

# 30. MICRO-INTERACTIONS

The product should respond to the user's actions.

Examples:

- button presses subtly compress
- selected rows become visually distinct
- navigation changes state immediately
- filters update predictably
- saved data produces confirmation
- destructive actions require deliberate confirmation
- drawers preserve the user's context
- expanded content (e.g. a claim's evidence) transitions without disorientation

The rule:

> **User action → understandable response.**

Do not animate merely because animation is available.

---

# 31. LOADING STATES

Never show a blank screen when content is loading — especially not while a local LLM is generating a response, which can take longer than a typical API call.

Use:

- skeletons for predictable structures
- progress indicators when actual progress exists
- optimistic updates where safe
- contextual loading messages for expensive operations (e.g. "Reviewing your recent labs and visit notes…" rather than a bare spinner)

Skeletons should resemble the final content structure.

Do not use skeletons as decorative shimmer animations.

---

# 32. EMPTY STATES

Every meaningful empty state must explain:

1. what is empty
2. why it is empty
3. what the user can do next

Example:

```text
No records yet

Upload a visit summary, lab report, or note and PHIRE
will start building your timeline.

[ Upload a record ]
```

Do not use:

```text
Nothing here yet ✨
```

unless the product context genuinely warrants that voice — it generally doesn't here.

---

# 33. ERROR STATES

Errors should be specific and actionable.

Bad:

```text
Something went wrong.
```

Better:

```text
We couldn't process this record.

The file may be corrupted or in an unsupported format. Try
re-uploading it, or add the details manually.

[ Retry ]
```

Never hide meaningful failures behind vague language.

Never blame the user.

For anything touching extracted or inferred health data, an error must be honest about *what* failed — parsing, extraction, verification — not just that something went wrong, since the user needs to know whether to trust what's already on screen.

---

# 34. SUCCESS STATES

Success should be immediate and proportional.

Use:

- inline confirmation
- toast
- state transition
- updated record

Do not create a giant celebratory animation for every successful operation.

Uploading a lab report or logging a meal does not need fireworks.

---

# 35. AI INTERACTION

AI is not PHIRE's visual identity — evidence-attributed reasoning is the product, and the interface must make that reasoning legible, not decorate it.

Do not create:

- floating AI orbs
- glowing chat bubbles
- sparkle buttons everywhere
- generic "Ask AI" interfaces detached from the user's actual record
- AI avatars or personas
- typing-dots or "thinking" animation used as spectacle rather than honest status

Prefer:

```text
User question / task
    ↓
Retrieved evidence (from the user's own records)
    ↓
Generated answer or claim
    ↓
Attribution (which record, which visit, which value)
    ↓
User judgment
    ↓
Action (save, dismiss, ask a follow-up)
```

The human remains in control.

Every AI-generated claim shown to the user must communicate:

- what was generated or concluded
- what evidence it's grounded in, and where that evidence came from
- confidence, expressed honestly (e.g. "based on 2 of your last 3 visits" beats a bare "87%")
- what the user can do next (verify, dismiss, ask why)

Never imply certainty the system does not have. Never present an inference as a fact from the record. Never let a claim appear on screen without a visible path back to its source, rendered in the stain (§05) so attribution is recognizable at a glance — this is the one non-negotiable rule in this document, because it is the product's core trust mechanism, not a UI nicety.

Always keep visible, in whatever restrained form fits the screen, that PHIRE is a decision-support tool — not a diagnosis, not a substitute for a clinician, not for emergencies. This does not need to be a scary banner; it needs to be honestly present.

---

# 36. COPY

Interface copy must sound like a product used by someone thinking carefully about their own health, not a wellness-app growth team.

Avoid AI marketing language:

- empower
- transform
- revolutionize
- unlock
- elevate
- seamless
- cutting-edge
- next-generation
- intelligent solutions
- harness
- reimagine
- optimize your health journey

Avoid:

> It's not X. It's Y.

Avoid fake philosophical copy.

Avoid alarmist copy and avoid falsely reassuring copy — both are dishonest about what the system actually knows.

Prefer concrete, calibrated language.

Bad:

> Unlock powerful insights into your health journey.

Good:

> Your resting heart rate has trended down over the last 3 months.

---

# 37. NAVIGATION LANGUAGE

Navigation labels should describe the user's destination in plain terms.

Prefer:

```text
Timeline
Ask
Records
Evidence
```

Avoid:

```text
Insights Hub
Impact Intelligence
Command Center
Mission Control
AI Workspace
Health OS
```

unless those are genuinely meaningful, load-bearing concepts in the product — none currently are.

---

# 38. RESPONSIVE DESIGN

Mobile is not a compressed desktop.

Design each breakpoint around the user's task.

### Desktop

Optimize for:

- parallel information (timeline + evidence panel)
- tables
- contextual panels
- navigation

### Tablet

Optimize for:

- reflow
- reduced density
- collapsible secondary information

### Mobile

Optimize for:

- one primary task (e.g. logging a meal, checking today's summary)
- progressive disclosure
- readable content
- thumb-friendly controls

Do not simply stack every desktop card vertically.

---

# 39. ACCESSIBILITY

Accessibility is part of the visual system, and it is not optional in a health product — some users interacting with their own health data will have disabilities that make this doubly true.

Required:

- semantic HTML
- keyboard navigation
- visible focus states
- accessible labels
- appropriate contrast
- appropriate touch targets
- screen-reader names
- reduced-motion support
- validation that does not rely solely on color
- health status conveyed by more than color alone (see §05)

Respect:

```css
@media (prefers-reduced-motion: reduce)
```

Never make animation necessary for understanding.

---

# 40. RESPONSIVE TYPOGRAPHY

Typography must remain readable.

Do not shrink body text excessively on mobile.

Do not force large headings to remain on one line.

Prefer natural wrapping.

Avoid horizontal scrolling unless the content genuinely requires it, such as a complex lab panel or claims table.

---

# 41. DESIGN TOKENS

All visual decisions must flow through tokens.

Do not scatter raw values throughout components.

Centralize:

- colors
- typography
- spacing
- radius
- shadows
- motion
- breakpoints

If a value is used repeatedly, it belongs in the design system.

---

# 42. COMPONENT SYSTEM

Recommended structure:

```text
components/
├── ui/
│   ├── Button
│   ├── Input
│   ├── Select
│   ├── Dialog
│   ├── Popover
│   └── ...
│
├── layout/
│   ├── AppShell
│   ├── Sidebar
│   ├── Header
│   └── PageHeader
│
├── data/
│   ├── DataTable
│   ├── Metric
│   ├── Chart
│   ├── Timeline
│   └── FilterBar
│
├── feedback/
│   ├── LoadingState
│   ├── EmptyState
│   ├── ErrorState
│   └── Toast
│
└── domain/
    ├── ClaimCard          (a generated claim + its evidence + attribution)
    ├── EvidenceReference  (a citation back to a source record)
    ├── RecordTimeline
    └── ...
```

Do not create abstractions simply for the sake of abstraction.

Do not create duplicate versions of the same component.

---

# 43. COMPONENT LIBRARIES

Component libraries may be used.

They are implementation infrastructure, not design direction.

If using shadcn/ui:

- customize tokens
- customize typography
- customize radius
- customize states
- customize spacing
- customize shadows
- customize component composition

Never ship default shadcn styling as the finished product.

The library provides primitives.

**The product owns the visual identity.**

In use: **NumberFlow** (figures roll to their value at another date) and **cmdk** (the finder's keyboard handling and list semantics, unstyled). A library is added when it makes a result quicker to read or to reach. Motion already covered by CSS and `<ViewTransition>` doesn't get one.

---

# 44. BENTO GRIDS

Bento layouts are not prohibited.

They are prohibited as a reflex.

Use a bento composition only when different information types genuinely require different spatial weights (e.g. a dominant primary trend beside smaller supporting metrics).

Do not make:

```text
large card
small card
small card
large card
```

merely because it looks trendy.

---

# 45. GRADIENTS

Gradients are not part of the default visual language. One exists: a range with no lower or upper limit ("under 100") fades out on its open side, because that is what an open range means.

A gradient may be introduced only when it has a clear purpose:

- image treatment
- atmospheric transition
- data visualization
- spatial layering
- semantic emphasis

Never use gradients merely to make a flat section "premium".

No default purple gradient.

No default blue-purple gradient.

No neon gradient.

---

# 46. BACKGROUNDS

Backgrounds should generally be quiet.

Do not use:

- dot grids
- radial orbs
- floating blobs
- random geometric decorations
- animated particles
- noise textures
- DNA-helix or heartbeat-line motifs used decoratively

unless they have a clear relationship to the product's content.

The default background is:

**plain slide glass: quiet, structured by typography and hairlines rather than decoration.**

---

# 47. DECORATIVE ELEMENTS

Every decorative element must pass this test:

> If removed, does the user lose meaning, orientation, hierarchy, or emotional context?

If no:

**remove it.**

---

# 48. DOMAIN MODEL

Unlike a hackathon problem statement received on day one, PHIRE's domain is known. Derive every screen from these five questions, answered concretely:

### Users

The person whose health data this is — tracking their own timeline, fitness, and nutrition, and reasoning about it with AI support grounded in their own records. (Not, at this stage, a clinician-facing product.)

### Entities

Patient/timeline record, source document (lab report, visit note, upload), extracted claim, supporting evidence, metric (vitals, labs, fitness, nutrition), trend, recommendation, chat/query session.

### Actions

Upload or connect a record, browse the timeline, ask a question about their health history, review a generated claim and its evidence, log fitness/nutrition data, review a recommendation, verify or dismiss a claim.

### Decisions

What questions to bring to a doctor, whether a trend is worth acting on, whether to trust or challenge an AI-generated claim, what fitness/nutrition change to try next.

### Outcomes

Better-informed conversations with real clinicians, earlier awareness of meaningful trends, sustained fitness/nutrition habits — never a diagnosis, never an emergency decision.

The frontend should emerge from these five answers, not from what looks good in a component gallery.

---

# 49. FEATURE-TO-UI TRANSLATION

When a new feature or screen is proposed:

```text
FEATURE
   ↓
WHICH USER TASK (from §48)
   ↓
CORE WORKFLOW
   ↓
ENTITIES INVOLVED
   ↓
ACTIONS
   ↓
DECISIONS SUPPORTED
   ↓
OUTCOMES
   ↓
UI
```

Never start with:

> "What dashboard should we build?"

Start with:

> "What does the user need to understand or decide, and what evidence does that require showing?"

---

# 50. SCREEN PRIORITY

Every new screen must have a primary job.

Before creating a page, define:

```text
User:
<who>

Goal:
<what they need>

Primary action:
<what they do>

Primary information:
<what they need to understand, and what evidence backs it>

Success:
<what changes after the task>
```

If this cannot be answered, the screen is not ready to design.

---

# 51. DASHBOARD RULE

A dashboard must answer:

1. What is happening with my health/fitness/nutrition right now?
2. What changed recently?
3. What's worth my attention or a conversation with a clinician?
4. What should I look at or log next?

If a dashboard cannot answer these questions, it is probably a collection of widgets rather than a useful summary — and in a health product, a widget collection with no clear "so what" is actively unhelpful, not just weak design.

---

# 52. INFORMATION HIERARCHY

Every screen must have:

```text
PRIMARY
SECONDARY
TERTIARY
```

Never make every component equally visually important.

Visual hierarchy comes from:

- position
- scale
- contrast
- whitespace
- typography
- density

not from adding more colors, and never from stoplight-coding a health value to fake urgency (§05).

---

# 53. DATA DENSITY

Timeline, records, and evidence screens may be dense.

Premium does not mean empty.

A useful screen may contain:

- tables
- filters
- timelines
- metadata
- charts
- evidence citations
- actions

The goal is **clarity at density**.

Do not remove useful clinical/personal context merely to make screenshots prettier.

---

# 54. REALISM

Never fabricate product credibility.

Do not create:

- fake testimonials
- fake clinical endorsements
- fake partner/certification logos
- fake impact numbers
- fake user activity
- fake patients or health records
- fake quotes

If demo data is necessary, clearly treat it as demo data internally, and never present a synthetic claim as if it came from a real evidence pipeline.

The product should demonstrate capability, not manufacture legitimacy — this matters more here than in most products, because false legitimacy in a health tool is a safety problem, not just a credibility one.

---

# 55. INTERACTION STATES

Every interactive component should consider:

```text
default
hover
focus
active
selected
disabled
loading
success
error
```

Not every component requires every state visually, but the interaction model must be complete.

---

# 56. FOCUS STATES

Focus must be visible.

Do not remove browser focus indicators without replacing them with a stronger accessible treatment.

Keyboard users must be able to understand where they are.

---

# 57. TOUCH

Touch targets must be comfortable.

Do not create tiny controls merely because the desktop design has enough space.

Avoid dense icon-only controls on mobile unless their meaning is universally clear and accessible.

---

# 58. ICON + TEXT

When an action is important, prefer:

```text
[ icon ] Action
```

over unexplained icon-only controls.

Icon-only controls require:

- recognizable icon
- accessible label
- tooltip where useful

Do not make users decipher a collection of mystery symbols, especially not for actions that touch their own health data.

---

# 59. TOOLTIP RULE

Tooltips explain unfamiliar controls or terms (e.g. a lab abbreviation).

They must not contain information necessary to understand the page, and they must never be the only place evidence or attribution for an AI claim is shown — that belongs in the interface itself (§35).

Important information belongs in the interface itself.

---

# 60. MODALS

Use modals sparingly.

Prefer:

- inline editing
- drawers
- dedicated pages

when the task is complex.

A modal is appropriate for:

- confirmation
- short focused action
- temporary contextual task

Do not put entire workflows inside tiny dialogs.

---

# 61. DRAWERS

Drawers are useful when the user needs contextual detail without losing their current location — this is the primary pattern for viewing a claim's evidence.

Examples:

```text
Timeline
   ↓
Claim detail drawer (evidence, source record, confidence)
```

The drawer should preserve context.

Do not turn the drawer into a full application hidden inside a panel.

---

# 62. NOTIFICATIONS

Notifications must be:

- relevant
- actionable
- dismissible where appropriate
- understandable
- calibrated — never alarmist about health data the system is not qualified to triage

Do not create notification spam.

Do not use toast notifications for information the user needs to act on later — a new claim worth reviewing belongs in the timeline, not a toast that disappears.

---

# 63. PREMIUM QUALITY

Premium does not mean:

```text
more gradients
more blur
more shadows
more animation
more rounded corners
more whitespace
more 3D
more effects
```

Premium means:

```text
better typography
better proportions
better hierarchy
better content
better states
better responsiveness
better accessibility
better interaction
better consistency
better restraint
better-attributed claims
```

---

# 64. THE HUMAN TOUCH

The product should contain at least a few details that feel authored rather than algorithmically assembled.

Examples:

- a carefully written empty state for someone with no records yet
- a plain-language narrative summary alongside a chart, not just the chart
- thoughtful, calibrated data labels (§36)
- a considered transition into a claim's evidence
- unusually good information hierarchy on the timeline
- deliberate, honest handling of uncertainty rather than hiding it

Do not manufacture "quirkiness".

Specificity beats novelty, and in a health product, honesty beats both.

---

# 65. AGENT OPERATING RULES

AI coding agents MUST follow this sequence before frontend work:

### Step 1

Read `DESIGN.md`.

### Step 2

Inspect the existing component system.

### Step 3

Inspect existing tokens.

### Step 4

Identify the user's task and screen purpose (§48–§50).

### Step 5

Reuse existing patterns.

### Step 6

Implement the smallest coherent design solution.

### Step 7

Check every relevant state.

### Step 8

Check responsive behavior.

### Step 9

Check accessibility.

### Step 10

For any screen showing an AI-generated claim, recommendation, or trend, verify evidence/attribution is visible per §35.

### Step 11

Perform the Anti-Slop Review below.

---

# 66. AGENT PROHIBITIONS

Agents MUST NOT introduce:

- a new font
- a new color
- a new radius
- a new shadow style
- a new icon family
- a new component library
- a new animation language
- a gradient
- glassmorphism
- decorative background effects
- decorative 3D
- generic AI visual motifs
- a health claim with no visible path back to its source evidence

without an explicit product/design reason.

Agents MUST NOT rewrite working UI merely to make it look different.

Agents MUST NOT replace existing design decisions with their own preferences.

Cross-folder changes that affect another owner's contract (per the root `CLAUDE.md`) are a heads-up moment, not a silent change — this applies to the `frontend/`/`backend/`/`ml/` boundary as much as to design decisions.

---

# 67. ONE-OFF PATTERN RULE

Before introducing a new visual pattern:

> **Does this pattern need to exist more than once?**

If yes:

Create a reusable primitive or extend an existing one.

If no:

Keep it local unless it represents a meaningful domain concept.

This prevents visual fragmentation.

---

# 68. DESIGN CHANGE RULE

If an agent believes the design system itself needs to change:

It must identify:

```text
Current rule:
<existing rule>

Problem:
<why it fails>

Proposed change:
<new rule>

Impact:
<what changes>
```

Do not silently alter the design system.

### Change record

**2026-12-25: Private Ledger → The Stained Slide**

```text
Current rule:
Warm cream canvas, Newsreader headings, oxide accent, ochre for evidence,
IBM Plex for everything else, a left sidebar, cards.

Problem:
Cream paper, an editorial serif and a terracotta accent have become the most
common look of generated interfaces (§02 in spirit, though not on its list).
Nothing about it belonged to a health record. Oxide and ochre were close enough
that "ochre means evidence" could not be learned. Charts grouped by unit put
glucose and LDL on one axis and medications nowhere.

Proposed change:
§01 the two-dye idea and the shared time axis; §05 color; §07-08 type;
§13 shell; §15 radius; §28 motion.

Impact:
All of frontend/. No backend, ml or API change.
```

**2026-12-25: The Stained Slide → The Cyanotype**

```text
Current rule:
Violet for the interface, pink for evidence, a dark strip across the top of
every page.

Problem:
The violet tint was not liked, and violet is itself a default of generated
interfaces (§06). The dark strip made each page two stacked panels. Pink
filled large areas and shared the screen with a second warm colour for alerts.

Proposed change:
§01 the cyanotype idea; §05 color; §13 the cover, the hanging chart. Paper, print and
slip as the three layers; plates, brushed edges and exposure as the imagery; one warm
colour that stays small. (A first version, one flat blue sheet, had no depth and was
replaced the same day.)

Impact:
frontend/, docs/BRAND.md and the brand files.
```

---

# 69. ANTI-SLOP REVIEW

Before delivering any frontend work, perform this review.

## A. Visual

- [ ] Does the interface look intentionally designed?
- [ ] Does it resemble a generic AI dashboard?
- [ ] Are cards being overused?
- [ ] Are rounded corners being used without purpose?
- [ ] Are shadows being used merely for polish?
- [ ] Is there unnecessary visual decoration?
- [ ] Is the hierarchy obvious?

## B. Color

- [ ] Is every wash of `--stain-soft` something that traces to a source?
- [ ] Is red small, and pointing at a record, the current page, or something that needs the person?
- [ ] Are semantic colors meaningful, and never used to imply a diagnosis (§05)?
- [ ] Is there any unnecessary gradient?
- [ ] Is there any neon color?
- [ ] Is color being used to compensate for weak hierarchy?

## C. Typography

- [ ] Is Ysabeau kept to 20px and above, and Atkinson used for the rest?
- [ ] Is typography doing the work of hierarchy?
- [ ] Is there unnecessary uppercase text?
- [ ] Are random words highlighted for decoration?

## D. Components

- [ ] Are existing components reused?
- [ ] Are new components actually necessary?
- [ ] Are component states complete?
- [ ] Does the interface look like untouched shadcn?
- [ ] Are cards used only where appropriate?

## E. Motion

- [ ] Does animation communicate something?
- [ ] Are transitions appropriately fast?
- [ ] Is anything moving merely for spectacle?
- [ ] Has the generic staggered fade-up pattern been avoided?
- [ ] Does reduced-motion work?

## F. Content

- [ ] Is the language concrete?
- [ ] Is there any AI marketing language?
- [ ] Is there fake credibility?
- [ ] Are labels understandable?
- [ ] Does the content reflect the user's actual task?
- [ ] Is copy free of both alarmism and false reassurance?

## G. Product

- [ ] Is the primary user goal obvious?
- [ ] Is the primary action obvious?
- [ ] Are loading states handled?
- [ ] Are empty states handled?
- [ ] Are errors actionable?
- [ ] Is success communicated?
- [ ] Is responsive behavior intentional?

## H. Trust & Safety

- [ ] Does every AI-generated claim show its evidence and source?
- [ ] Is confidence expressed honestly, not just as a bare percentage?
- [ ] Is it clear PHIRE is decision support, not diagnosis?
- [ ] Would a person reading this about their own health feel informed, not alarmed or falsely reassured?

## I. Humanity

Ask:

> **Could a designer explain why every major visual decision exists?**

If not, redesign it.

---

# 70. THE SCREENSHOT TEST

Before finalizing a major screen:

Hide the browser chrome.

Look at the interface as a screenshot.

Ask:

> Does this look like a real product?

Then ask:

> Could I identify the product's visual identity if the logo were removed?

Then ask:

> Could someone reasonably accuse this of being generated from a generic AI prompt?

Then ask:

> If this screen shows a health claim, is it obvious where that claim came from?

If the answer to the third question is yes, or the fourth is no:

**do not ship it.**

---

# 71. THE FIVE-SECOND TEST

A first-time user should understand within approximately five seconds:

1. where they are
2. what this screen is about
3. what matters most
4. what they can do next

If the user must decode the visual design first, the design has failed.

---

# 72. THE REMOVAL TEST

For every decorative element:

Remove it temporarily.

If the interface becomes:

- clearer
- faster
- calmer

without losing meaning:

**keep it removed.**

If removing it causes:

- hierarchy loss
- orientation loss
- context loss
- emotional loss
- loss of evidence/attribution

then it may belong.

---

# 73. THE "WHY" TEST

Every major design choice should survive this sentence:

> "We did this because..."

Examples:

> We keep the exposed blue for evidence because attribution has to be recognizable at a glance.

> We put everything on one time axis because a result means little without what else was happening then.

> We set small text in Atkinson Hyperlegible because misreading a digit in a result matters.

> We use tables for lab panels because users need to scan and compare values across visits.

> We never color-code a symptom red/yellow/green because that would imply a clinical judgment the system isn't making.

> We show a citation on every generated claim because attribution is how the user decides whether to trust it.

If the sentence cannot be completed honestly:

**remove the decision.**

---

# 74. FINAL QUALITY BAR

The final frontend should feel:

### At first glance

Distinctive.

### After five seconds

Understandable.

### After five minutes

Efficient.

### After repeated use

Comfortable.

### Under stress (a concerning result, an ambiguous trend)

Reliable, calm, and honest about what it does and doesn't know.

That is the standard.

---

# 75. FINAL RULE

## DO NOT DESIGN FOR THE SCREENSHOT.

Design for the person reading about their own health.

The screenshot should look good because the product is trustworthy.

Not the other way around.

---

# DESIGN MANTRA

```text
Purpose before decoration.

Hierarchy before aesthetics.

Typography before effects.

Evidence before claims.

Content before components.

Interaction before animation.

Clarity before novelty.

Specificity before trends.

Restraint before spectacle.

Honesty before confidence.

Human needs before AI defaults.
```

**If the interface feels impressive but the reason for the impression is unclear, it is not finished. If a claim feels trustworthy but its evidence is unclear, it is not finished either.**
