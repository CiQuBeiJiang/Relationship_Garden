# Product review

## 1. Add a reply brief and letter-writing workflow — L

**What:** Replace “去回复” with “Prepare reply.” Open the person panel directly into a brief containing:

- Unanswered questions from them
- Promises you made
- News and topics worth following up
- Changes since your last outgoing letter
- An editable outline with “Copy” and “Mark as sent”

Marking a letter as sent should let the user select which questions and promises it addressed. Store those links on the outgoing `Entry`, for example through `resolved_by_entry_id`. A lightweight `Draft` or `ReplySession` would preserve unfinished outlines.

**Why users would care:** The product currently identifies that somebody needs a reply, but then drops the user into a general-purpose detail drawer. It stops immediately before the main job: writing the letter. Worse, recording any outgoing message currently completes **every** open question automatically, including a blank “已回复” entry. That can silently erase useful context.

The product should assist with preparation, not generate an impersonal letter by default.

## 2. Make AI extraction reviewable before it changes the garden — M

**What:** Turn pasting into a two-stage flow:

1. Paste the letter or message.
2. Review an editable preview of the summary, questions, promises, news, interests and birthday changes before confirming.

Each extracted item should support edit, remove and accept controls, with a short source excerpt where useful. Keep the original text only in browser memory until confirmation unless “save original” is selected. This could use a preview endpoint followed by a transactional commit.

**Why users would care:** AI output currently writes directly into entries, follow-ups and profile fields. Corrections are possible only afterward, scattered across several sections. One bad extraction can affect reminders, plant state and future letter preparation. Given the privacy-sensitive input, users need a clear moment where they can see exactly what will be retained.

## 3. Give each relationship its own contact rhythm — M

**What:** Add optional fields such as `cadence_days`, `next_contact_on`, `snoozed_until` and `reminders_enabled`. Offer simple presets—weekly, monthly, quarterly, “no schedule”—and infer a suggested rhythm from history so setup remains optional.

Use that rhythm for plant state and Today prioritization. The person panel should offer “Remind me next month” and “This relationship does not need reminders.”

**Why users would care:** Fixed seven- and thirty-day thresholds do not work for a general relationship tool. Seven days may be alarming for a partner, completely normal for a penpal and overly demanding for an old colleague. Incorrect urgency creates guilt and teaches users to ignore the Today screen.

## 4. Surface promises as actual reminders — M

**What:** Extend promise follow-ups with `due_date`, `remind_on` and `completed_at`. Let AI propose dates from phrases such as “I’ll send it next Friday,” while keeping them editable in the extraction preview.

Show due and overdue promises on Today, either as a compact “Things I said I’d do” section or as high-priority context inside the relevant person’s reply card. Undated promises can default to “before the next reply.”

**Why users would care:** Promise extraction is one of the product’s strongest ideas, but promises are currently buried inside a person drawer and have no timing or home-screen visibility. Users are unlikely to revisit every plant to discover what they committed to doing.

## 5. Store news as evolving relationship memory, not just a latest summary — L

**What:** Add a source-linked `Memory` or `Update` model with fields such as `text`, `category`, `observed_at`, `source_entry_id`, and `superseded_by_id`. In the person panel, replace the single “recent situation” card with:

- “Since your last letter”
- Current life updates
- Older updates in a collapsible timeline

Use these updates in the reply brief, and let users correct or mark outdated facts.

**Why users would care:** The product claims to remember someone’s news, but the implementation retains it mainly as entry summaries. The panel displays only the latest incoming entry, so important information from earlier long letters quickly becomes difficult to retrieve. Durable, dated memory is what makes the garden more useful over time instead of becoming a decorative correspondence log.