# Changelog

User-visible changes, newest first. Every user-visible change goes here in the same commit (studio rule).

## Unreleased: Sign in with Apple

- **Continue with Apple** on iPhone, above Google on the sign-in screen. Apple can hide your email behind a private relay address; that works too. Deleting your account also tells Apple to forget the sign-in (it asks you to confirm).

## Unreleased: PlantKeeper on your phone

- **A phone app (first build):** PlantKeeper now builds for iPhone (and Android) from the same code, as "PlantKeeper". You sign in with Google on the phone; signing in with an emailed link comes to the phone later.
- **Reminders for garden jobs:** on the phone, Settings has a Reminders switch. Turn it on and pick a time (7 am to 7 pm), and PlantKeeper sends one note on each day your garden has jobs ("2 garden jobs today: Deadhead lilium and Take cuttings from hydrangea."), for the next four weeks. Opening the app sets up the weeks after. Tapping a reminder opens Home. Reminders stay on that phone and are off until you turn them on.
- **Fits the phone:** pages keep clear of the notch and the home bar, and move up when the keyboard opens so the box you're typing in and its button stay in view. On the phone, your postcode's own climate is used (it was falling back to the state's capital city).

## Unreleased: the plants you already have

- **My garden:** on the phone, the Garden tab now lists every plant you have by place ("Front bed", "Pots by the door"), food or flowers, with how old it is and its next job ("Take cuttings now", "Prune in July"). The Map button still opens your drawn garden. On a computer it's "My plants" in the sidebar.
- **Add a plant you already have:** search the catalogue; when a name covers different plants ("lily", "hydrangea"), pick the one that looks like yours by its flower colours and a line about it. Then say where it is, roughly how old, how many and, if you like, how tall. A plant we don't have yet can still be added: say what kind it is and it gets general care for that kind, clearly marked as general.
- **A care page for each plant:** care at a glance (deadhead? cut back, and how far? prune? take cuttings, and is it big enough?) in your postcode's months, what not to do, the year ahead month by month, any weed warning for your state and whether it's toxic to pets. It's from draft plant data and says so.
- **Home shows these jobs too:** deadheading, pruning, cutting back and watering for flowers and natives sit beside the food garden's jobs, and Home opens on them as soon as you've added a plant. Jobs from before you added a plant aren't shown as missed. A job with a season, like taking cuttings in early summer, stays on Home until that part of the season ends, with its dates ("3 Dec to 30 Dec"), rather than dropping off after two weeks.
- **New how-to: cutting back** perennials, grasses and bulbs (leave bulb leaves until they yellow). **Deadheading** now says what to do by type of plant: bulbs, shrubs with big heads, hydrangeas, and when to leave old flowers on.

## Unreleased: your say over the plan

- **"Not this" and "Grow it anyway":** in your growing summary, any plant we'd grow can be turned down ("Not this": you'd rather buy it, and it stays on what you eat), and anything left out for lack of room or sun can be brought in ("Grow it anyway": it goes in first, wherever it fits, even where the sun map says it's too shady). The summary works itself out again straight away, and both can be undone. Plants you asked for say "You asked for it".

## Unreleased: flowers for the bees

- **Fixed: plans left beds half empty.** The plan reserved each tomato, cucumber, potato or pea plant the room it would need in a field row, but puts them in a bed at closer spacing, so it said "no room" while half the bed was bare most weeks. It now reserves bed spacing, fits more kinds in (two Melbourne beds: 20 kinds instead of 12) and covers more of what you eat. Anything that still can't fit is listed under "No room" rather than shown as part of the plan. Feed my family's "To cover more" and Tell me what I need now count ground the same way, so they suggest the m² a bed really needs.
- **No cool spot:** if you said you have nowhere cool to keep food, the growing summary says potatoes and onions will keep only a few weeks (so the plan grows only what you'll eat in that time) and that pumpkin and sweet potato keep for months in an ordinary room.
- **The first weeks explained:** "46 weeks with something to pick" now says when that's every week once the first crops are ready, after about the first six. The missing weeks are the wait for the first harvest, not a gap in the year.
- **Herbs dry:** parsley, basil, thyme, mint, dill, coriander and rosemary now say they keep dried for cooking, about 6 to 12 months (drafts), instead of "best picked as you need it". Oregano, sage and chives still have no drying figures.
- **Ranges, not promises:** the growing summary now gives how much of your vegetables the garden covers and what it's worth as a range for a poor and a good year ("13 to 24%", "$250 to $300"), since yields vary a lot.
- **Flowers among the vegetables:** in a garden with more than about 10 m² of beds, the plan keeps about 7% of it for two kinds of flower that bring bees (for zucchini, pumpkin and beans) and the insects that eat pests, such as cosmos and marigold. The growing summary lists them, any can be turned down ("No cosmos"), and "Bring back" undoes it. Smaller gardens keep all their room for food.

## Unreleased: more vegetables weighed

- **Sweet corn goes in a block of at least eight** so it pollinates, or not at all. And the plan never grows more zucchini (1 for one or two people, 2 for more), cherry tomatoes (1 per two people) or cucumbers (1 per person) than a household can keep up with, unless you asked for them with "Grow it anyway".
- **Broccoli, sweet corn and cherry tomatoes now have yield figures** (drafts), so the growing summary weighs them like everything else instead of squeezing them in last. Bok choy, celery, chilli and rocket still have none.

## Unreleased: looking after the store

- **Jobs for food that keeps:** when onions, garlic or sweet potatoes finish, Home asks you to cure them (how many days, somewhere dry, airy and out of the sun). Then, for onions, garlic, sweet potatoes, pumpkins and potatoes, it reminds you every three weeks to look over the store: eat the small or marked ones first, throw out any going bad, rub sprouts off potatoes, and keep onions and potatoes apart. The reminders stop when the food would normally be eaten or past keeping, and carry on after you've pulled the crop out.
- **New how-to:** "Curing and storing a crop that keeps", linked from those jobs.

## Unreleased: harvests counted once

- **New how-to: taking cuttings.** Learn now explains softwood, semi-hardwood and hardwood cuttings, and how much a small plant can spare. It's a first draft and not yet checked. Plant records can now say when to take cuttings, when to deadhead after flowering and what not to do, ready for care of the plants you already have (ADR 0017).
- **Fixed: someone signing in on a browser another account had used could see that account's plan.** If the last person's session ended without them signing out, the next account started from their answers, postcode and plants, and a new account saved them as its own. Each account now starts from its own plan only.
- **Pot gardens get sun too:** a pot garden now shows "Sun from your map" like a bed, and the plan checks it, so a shady balcony isn't planned with tomatoes and capsicums.
- **A garden of pots only can be planned from the Garden page:** with just a pot garden drawn, the Garden page no longer says to draw your garden first, shows what you have ("1 pot garden: about 3.6 m² to grow in") and offers "Plan what to grow", which opens Grow's planner on the map.
- **Start completely fresh:** when you've placed plants by hand, "Plan it for me" now says how many it will keep and offers "Start completely fresh", which plans around nothing but what's in the ground or ticked planted. You can undo it straight after. The question now shows in the middle of the screen wherever you've scrolled to, and the summary says when it's planning around plants you placed by hand.
- **One way to plan the year:** in Grow's planner, "Plan my year" is now "Plan it for me". It opens your growing summary, so you see what the garden could give and why each plant is there before anything changes, and it asks before replacing what's only planned. "Fill my garden" stays: it only adds what's still to place.
- **Fixed: Feed my family counted most harvests three times.** A tomato plant expected to give about 7 kg was adding about 20 kg to the year, and the same for every crop that is picked for one season and pulled (capsicum, zucchini, lettuce, beans and the rest). So the chart showed big gluts that weren't real, "more than you'll eat or keep" warnings came too early, and "your garden covers" read about three times too high for those crops. Each harvest is now counted once. Expect your cover to read lower than before, and to be closer to the truth. Fruit trees and other perennials were not affected.
- **Why it's in your plan, and how it keeps:** under each plant in the growing summary, one line says why it earned its place ("Dear to buy: about 16 dollars a kg in a shop", "Quick: several crops a year from the same ground") and how it keeps in your house, easiest first: left in the ground, on a cool shelf, in the fridge, dried, frozen, and only then pickled or bottled, with how long each lasts where you live. Ways you haven't said you use are marked, and we never suggest bottling something that keeps on a shelf.
- **Your time counts:** the growing summary shows about how many minutes a week the plan takes to look after. If you said you have 15 minutes or an hour a week, the plan stops at the ground that much time can tend, and says so, with the rest of your space left free.
- **A little and often:** "Plan it for me" now sows salad leaves, spinach, carrots, spring onions, beans, peas and other quick crops one patch at a time through the year, not all of them on the same day. So there's a steady handful each week rather than a burst and then nothing for weeks. Tomatoes, potatoes and other crops you harvest together still go in together.
- **Quick start for pots:** on the getting-started steps, "I grow in pots" asks about how many pots you have room for and how big, and makes the space. The plan then adds each pot, the right size for its plant. A garden of pots only now goes through the growing summary and Plan it for me like any other (herbs and salad leaves come first).
- **Undo for Plan it for me:** after planning, the summary says how many plantings went in and offers Undo, which puts everything back as it was.
- **The summary knows your sun:** a crop that needs more sun than your sunniest bed gets isn't planned, and the summary says which were left out for that.
- **What if you kept more?** A card on the summary works out what the same garden would cover with a cool store, a spare fridge, a chest freezer and bottling or drying, and says so plainly when it's space, not storage, that limits your garden.
- Plans made by "Plan it for me" count whole crops a year for each plant (two lots of tomatoes end to end in Melbourne, not 1.8 of one), so the counts match what the year gives more closely.

## Unreleased: your growing summary, and Plan it for me

- **Your growing summary:** step 3 of getting started shows what your garden could give your family before you plant anything: about how much of the vegetables you eat, how many weeks have something to pick, roughly what it's worth a year at shop prices, a chart of the year, what we'd grow (best use of the space first) and what was left out and why.
- **Chosen for your space:** what to grow is now picked for the beds and pots you actually have. A small garden gets herbs, salad leaves and tomatoes before potatoes and onions, never more of anything than you'd eat or keep, and a little over for sowings that fail. Fruit trees are only suggested for fruit tree spots, never a raised bed.
- **What matters most?** A new question in the welcome and in Settings › About us, and a switch at the top of your growing summary: **save the most money**, **grow the most food**, or **a balance of both**. It decides what gets the space when there isn't room for everything, and the summary changes as you switch. Until you choose, it follows your goals.
- **Save the most money:** potatoes, onions, carrots and pumpkin cost little in a shop and take a lot of ground, so they're only planned once everything dearer has its place. In a small garden that means they're left out, and the summary says so. **Grow the most food** brings them in.
- **Carrots, beetroot and radishes are no longer over-counted:** their expected harvest was about three times too high (a row-grown weight for each of the many plants in a close-sown patch). A carrot patch is now about 0.6 kg, not 1.6 kg, so plans and forecasts for them are smaller and gluts of them rarer.
- The summary can be opened again from Feed my family ("What could this garden give? Plan it afresh").
- **Plan it for me:** one button on the summary lays out the whole year in your beds, exactly as the summary showed, and opens Grow on it. It never touches anything in the ground, ticked planted or placed by hand, and asks before replacing plantings that are only planned.

## Unreleased: getting started in four steps

- **Getting started:** after the welcome questions, one page shows four steps in order, with what's done and what's next: about you and what you eat, your garden, your growing summary, and plan it. It replaces the "How would you like to start?" doors. Nothing is locked; each step opens and can be changed at any time. The same steps sit at the top of Start here, and Home leads to them, until you've planned something.
- **Quick start for beds:** say how many beds you have and how big (1.2 × 2.4 m, 1.2 × 1.2 m, 1 × 2 m, 0.9 × 1.8 m or 1.2 × 3 m) and they're made in a row with a path between. Move, turn or resize them on the map afterwards, or draw your garden there as before.

## Unreleased: what we eat, as amounts

- **Say how much you eat, not just what.** The foods question (in the welcome and in Settings › About us) is now a list with an amount beside each food, a week or a month: lettuces and avocados by the each, herbs by the bunch, the rest in kg. Our estimate for your household is already there in grey, so leave anything you're not sure of. "Don't eat" takes a food out (it replaces the "We don't like" list). The separate kg-a-year card in Settings is gone: this is the same thing, asked where you'd expect it.
- A running total under the list shows about how many kg of vegetables and fruit a week your answers come to, beside what Australians buy on average.
- "Who's at home?" now comes before the foods question, so the estimates are for your household.
- **Your family's year, Feed my family and Tell me what I need now count every food you eat**, not only the ones you ticked, and they work before you've answered anything, using our estimates. If you answered with ticks before, nothing changes until you change the foods question; then your ticks become amounts ("loads" more than our estimate, "a little" less, unticked foods "Don't eat"), and some numbers come out a little lower, because unticked foods no longer push the others up.

## Unreleased: Even it out

- **Carrots, beetroot and radishes are no longer planned nearly three times over.** The plan worked out a patch's harvest from the crop's row spacing (about 0.6 kg a carrot patch), while the forecast counts the plants a patch actually holds (16 carrots, about 1.6 kg). Both now count the plants in the patch, so a garden is no longer mostly carrot.
- **"Plan 6" now does something:** besides the plan's count, it takes out the extra plantings across the year (Undo puts them back). Plants ticked planted stay; plants you placed by hand go too, since you asked for fewer.
- **The month bar and the planner agree:** the panel's "to place" for a month is the same number as the dot under it, so you can see which plant a month is short of. Plan my year now also fills any month still short after the four seasons (a crop sown late one season used to leave the next season's later months empty).
- **Start completely fresh:** Plan my year keeps plants you placed by hand, and now says how many; "Start completely fresh" takes those out too (never what's planted).

- **Even it out** (Feed my family): "Find ideas" tries a few changes to your plan and shows the ones that feed you through more of the year, best first, each with the chart now and with the change, and "Do this" (Undo puts it back). The ideas: spread a glut that all goes in at once; grow less of a glut now and some for the lean months; swap some of a glut for a crop the family eats that's picked when the garden runs short; or add that crop where there's room. Each is checked against the whole year, eaten fresh or kept, and an idea that would grow more to throw away than it adds to the table isn't offered. Only planned plants change: anything planted or pinned stays.

## Unreleased: your own amounts, auto-calculate, and Save

- **Jobs only for what's real:** Home no longer fills up with jobs for plants that are only planned. Confirm your plan (Home asks) to get the jobs to sow and plant it; a plant's care and picking jobs start once it's ticked planted. Ticking a planting-out job (or sowing straight into the bed) ticks the plant planted. Plan my year makes a new plan, so it asks to be confirmed again.

- **Your property on the map:** under Around the garden, draw your block of land (a box, or its real outline with the pen). It shows as lawn under everything else, so you can see what's yours; a tap on a bed inside it still picks the bed.

- **The garden map is much quicker:** it no longer reworks every count, season and suggestion each time anything on the page changes, and beds keep their painted soil instead of redrawing it on every frame while you pan or drag. The sums behind it are faster too: on a garden of five beds and about 150 plantings, a change now takes about 35 ms to work out instead of about 300 ms; Fill my garden about 0.2 s instead of 0.9 s; Plan my year about 1.5 s instead of 10 s.

- **How much you eat:** a new card in Settings › About us lists the foods you eat with how much we think you eat a year. Type your own figure for any of them (3 kg of tomatoes, say) and it's used exactly; type 0 to leave a food out of your plan; leave it on "auto" and we work it out. Your own figures aren't changed by the season-end "too much / not enough" answers.
- **Auto-calculate everything:** a switch for beginners and first years. Each time you save, the whole plan is worked out from your family: every food you eat that grows here, sized to as much of the year as you can eat while it crops, store or preserve, so you don't grow a glut you can't keep. Flowers and plants that aren't food stay as they were.
- **Save:** About us now has a floating Save button. Changes wait until you press it, and your plan and your family's year are worked out once when you do. Leaving with unsaved changes asks whether to save them.

## Unreleased: plant counts that add up, new foods counted, where things will grow

- **Fixed: plant counts that kept growing.** Your plan's numbers mean "this many growing at once", but Grow, Fill my garden and Plan my year counted every planting due in the coming year, so a year of successions read as all at once ("Basil 32 of 12"). Each Fill then saved even bigger counts. Now only plantings growing at the same time as a new one count. Counts already saved too high stay until you change them (the "Plan N" buttons under "More than you'll eat or keep" do it in one tap).
- **The new foods count in Feed my family:** peas, English spinach, rocket, bok choy, leek, celery, dill, watermelon, mandarin, orange, avocado, mango, banana, peach, blueberry and raspberry now have how-much-Australians-eat figures, so ticking them changes your family's estimate. Cherry tomatoes count as tomatoes. Avocado now sits under Salad, where the national figures put it.
- **Warnings for trees that won't last the winter:** a frost-tender tree (mango, avocado, banana) where winters bring frost gets a warning, with what to do: a big pot you move into a greenhouse or onto a covered verandah, or the warmest sheltered spot, covered on frosty nights. Lemons, mandarins and oranges take light frost.
- **"It would grow in a greenhouse":** when a crop doesn't suit your garden outdoors but would under cover (about 5 °C warmer and frost-free), the app says so and when to plant, instead of just "not suited". Watermelon in Hobart, for example.
- **Chill:** where there's almost no winter chill (Darwin), the app says a peach, blueberry or raspberry won't fruit and that a greenhouse won't help, rather than suggesting a low-chill variety.

## Unreleased: eight fruits

- **Fruit you can plan:** mandarin, orange, avocado, mango, peach (and nectarine), banana, blueberry and raspberry, with years to first fruit, pollination, dwarf and pot options, care (feeding, pruning, netting), picking and keeping. They're drafts (unverified) from ABC Gardening Australia, with Vermont yields for the berries. Bananas say up front that most states need a permit and certified stock.

## Unreleased: nine more edibles

- **Nine more plants you can plan:** peas, English spinach, rocket, bok choy, leek, celery, dill, watermelon and cherry tomato, with spacing, care, picking and keeping. They're drafts (unverified) from ABC Gardening Australia, Sustainable Gardening Australia, Cornell and the University of Vermont. A cherry tomato counts towards your family's tomatoes.

## Unreleased: the pantry (a harvest that lasts through the year)

- **How do you keep food?** A new, skippable question in the welcome and in Settings › About us: a cool dark spot (none, a shelf, plenty), fridge room (the crisper or a spare fridge), freezer room (a drawer, half a freezer, a chest freezer), whether you freeze, bottle or dry, and whether you share spare food. If you skip it, we assume a shelf, a crisper, a freezer drawer and freezing only.
- **Feed my family counts what's kept:** spare harvest now goes on a cool shelf, into the fridge, freezer or jars (as you said you do) and is eaten in later weeks until it runs out or spoils. Coverage counts food eaten fresh, from the store and from the freezer or jars. What has nowhere to go is spare. Frozen or bottled tomatoes count only towards the cooked part of what you eat. Space is shared between foods, staples first, and keeping times shorten in a warm house.
- **A new Feed my family chart:** each week's bar shows what's eaten fresh, from the store, and from the freezer or jars, with spare above. The axis stops at about twice what you eat, so one glut doesn't flatten the year; a cut bar says how much is above it ("+62 kg"). A strip underneath shows what's in the pantry through the year. Under the chart, three plain sentences: how many weeks are covered, your hungry gap, and how much has nowhere to go (and roughly when), plus anything that would spoil. In By food, a kept crop says how long it lasts: "Picked Feb, lasts until about May".
- **More than you'll eat or keep:** Grow and Feed my family now name crops grown well past what your family eats or can keep ("About 321 kg more tomato than you'll eat or keep. Grow 1 instead of 33, or plan to share"). In Grow, one tap sets the plan to that.
- **Sized by job:** Tell me what I need and the suggestions in Grow no longer propose more of a crop than you can eat while it crops, keep in your house, or put by. Staples are sized to how long they keep here, gluts to the fresh weeks plus about half a year of cooked use when you freeze or bottle, and standing crops to their weeks in the ground.
- **Storage facts for the food plants** (drafts, to check): how long each keeps on a cool shelf or in the fridge, what freezes, bottles, pickles or dries, how long it can wait in the ground, and its job in the kitchen (picked daily, a staple to store, a glut to preserve, or one that stands in the ground).

## Unreleased: how you eat, months still to plan, pots that fit

- **Three new questions in Settings › About us:** how you mostly eat (meat most days, meat sometimes, vegetarian, vegan), what's on your plate most weeks (tap potatoes, rice, pasta, bread, sweet potato or pumpkin in the order you eat them), and "does this look right?" under a plain picture of the estimate ("about 9 kg of vegetables a week, roughly 2 full shopping bags"). Vegetarian and vegan households need more vegetables. A household that eats mostly rice and pasta needs far fewer potatoes. "We eat less" or "we eat more" moves every food by about a quarter or a third.
- **Feed my family's need line is labelled honestly:** "What you eat of the foods you ticked". It counts only ticked foods, which is why it can look low if you've ticked only a few.
- **By food shows what the garden grows:** a new "Garden grows" column, next to "Eaten when needed" (was "Garden covers"), so 70 capsicum plants no longer show as covering only 846 g with no sign of the 160 kg grown. More than twice what you eat shows in amber.
- **The month bar shows which months aren't fully planned:** an amber dot and a number (how many plantings that month still needs) under each month that's short.
- **Pots that fit the plant:** a pot is now at least as deep as the plant's roots go (up to 45 cm), and for vegetables and herbs at least as wide as the plant grows. Fill my garden picks pots that size, and a pot that's too shallow is turned away. Trees and shrubs keep their own pot minimum.
- **Fruit tree spots take only trees:** auto-planning no longer puts basil or anything else in a fruit tree spot, and dropping a non-tree there says why.
- **Plan my year starts from scratch each time:** it takes out what's only planned (not yet in the ground, not marked planted, not pinned) and plans the whole year again, so pressing it twice doesn't pile a second plan on the first. Pin anything you want it to keep. Before it does, it asks ("Plan the whole year again?") and says how many plantings it will take out. Undo brings the old plan back.

## Unreleased: planned rows, honest gaps, bigger plants

- **Crops in blocks of rows:** Fill my garden, Plan my year and Auto-arrange now give each crop its own rows, running east–west, packed from the south edge. Tall crops and climbers go first, along the south side, so they shade nothing. Each crop first gets a fair share of the free ground, then goes in as one block, and only leftover room is shared out a little at a time. A crop already in a bed stays in that bed when there's room. In a 6 × 2.5 m plot you now get rows of tomatoes, then a row of basil, a block of carrots, a row each of capsicum and zucchini, and lettuce to the north, instead of a scatter.
- **To cover more counts only what planting more would fix:** a crop short outside its season (capsicum in winter, say) is no longer suggested by the full shortfall. The suggestion is sized by what one more planting, put in at its next start, would actually cover, and says when the rest falls outside the season. If no planting now would help, Feed my family names the crop and suggests buying or keeping some of the glut. Fill my garden counts the extras from the month you're looking at, so plants already there aren't counted twice.
- **Nothing goes where a later crop is planned:** in a bed, putting a plant in, drawing a row or dragging a plant now checks everything planned for that spot while the new plant would be growing, not only what's there on the day shown. If something's in the way, it says which crop and when it goes in, and the plant isn't put there. Auto-arrange in a bed keeps plantings due more than four weeks later (such as next season's from Plan my year) where they are, and arranges around them.
- **Bigger plants:** watercolour plants are drawn about one and a half times their spacing, so neighbours overlap a little and less bare soil shows, as in a real bed. In a pot, the plant stays inside the pot.

## Unreleased: painted soil, pot materials, neat rows

- **Painted soil:** beds, plots, pots, boxes and grow bags are now painted as soil, with soft washes and small clods, so the watercolour plants sit on something drawn rather than flat brown. Each bed keeps its own pattern, which stays put as you zoom.
- **What it's made of:** a pot, box or grow bag can be terracotta, plastic, glazed, concrete, fabric, timber or steel, and a raised bed's edge timber, steel, brick or stone, or none for a bed dug into the ground. Choose it under "Made of" (or "Its edge") when the area is selected. The map and the bed editor draw the rim in that material around the soil. Pots start as terracotta, bags as fabric, and beds and boxes as timber.
- **Neat rows:** Fill my garden, Plan my year and Auto-arrange now try each crop in straight rows at its own spacing first, lined up with the bed's edges, before squeezing plants in anywhere they fit.
- **Plan my year shows its progress:** a card over the garden says which season it's fitting in (1 of 4 to 4 of 4), with a progress bar and a note that it can take a little while. Fill my garden shows a shorter version. Neither can be started twice while it runs.

## Unreleased: balanced filling, and loading screens

- **Fewer strawberries:** crops that give little food for their room (under 1.5 kg a m² a year: strawberries, asparagus, garlic, kale, rhubarb, parsley) are now kept to about 1 m² each. For a family of four, "about half" used to ask for 41 strawberry plants. It now asks for 11. Tell me what I need, To cover more and the room left in a pot garden all follow this, and To cover more stops suggesting a crop once you have that much.
- **Fill my garden and Plan my year now close the gaps in To cover more:** they add what Feed my family says you're short of to your plan's own amounts, so a bed you add for more food gets those crops, and your plan's counts go up to match.
- **Fill my garden shares the room out:** each crop gets about half a square metre at a time, round by round, so a small bed gets some of everything instead of filling up with the first crop on the list or the one with the biggest gap. The plants of one crop put in one bed on one day still show as one planting.
- **Loading screens:** every screen that waits for something (your garden, your plants, the climate for your postcode, the journal, harvests) now shows the same spinner and says what it's loading, after a short pause so quick loads don't flash. The garden page no longer shows the plant list for a moment before the map. One component (`src/ui/Loading.tsx`) draws it, ready for a custom animation.

## Unreleased: app icon

- The phone app's icon is now the watercolour eggplant, tomato and carrot on white, in place of the leaf. On Android 13 and later, themed icons use a one-colour version of the same drawing.
- The phone app opens on the watercolour logo on white while it loads.

## Unreleased: watercolour illustrations

- **Watercolour illustrations for flowers and Australian natives:** 16 plants already in the app get theirs now, including kangaroo paw, correa, hardenbergia, westringia, hydrangea, gardenia, foxglove and echinacea. 205 more flowers and natives are drawn and waiting for their plants to be added, and the list now includes mushrooms and more edibles for next month.
- **A new logo:** a loose watercolour eggplant, tomato and carrot, in the sidebar and on the sign-in and setup screens. The browser tab's icon is the watercolour tomato.
- **Illustrations everywhere a plant has one:** Home's jobs, the planner's lists, the tray, harvests, Feed my family, pot gardens and the plant lists all show the watercolour in place of the icon. On the garden map they're drawn bigger, filling each plant's spacing circle.
- **All 58 food plants in the app now have watercolour illustrations** in place of their icons, from tomato and lettuce to lemon myrtle and warrigal greens. 138 more (the whole 196-plant list) are drawn and waiting for those plants to be added.
- The illustration list now covers 196 edible plants, most popular first, including ones the app doesn't have data for yet, so their pictures are ready when they arrive (`data/illustration-list.json`).
- The plant illustrations will be hand-drawn watercolour stickers of the produce itself (the fruit, root, bunch or flower), with a white sticker border, so they sit well on any background. None are in the app yet: `docs/ILLUSTRATIONS.md` has the new style, a subject for each of the 57 food plants, and how to add them (ADR 0014).

## Unreleased: planner fixes

- In Grow, raising how much to grow (a taste, about half, as much as we can) now suggests more of plants already on your list, such as "3 more plants (8 in all)". **Add**, or dragging the suggestion onto a bed, raises the count to that.
- Beds drawn corner by corner with the pen now show the faint 10 cm grid in Grow, kept inside their outline, as rectangular beds do.
- Beds drawn corner by corner with the pen now show their plants, in Grow and on the phone's garden map, as rectangular beds and pots already did.
- In Grow, the label under a bed ("room for 4") now matches what a drop puts in. Dropping a plant tries every way of lining it up on the bed's 10 cm grid and uses the one that fits the most, so the number no longer depends on where in the bed you let go.

## Unreleased: Grow is the planner

On a big screen, **Garden** is now for the layout and **Grow** is where you plan what to grow (ADR 0013).

- **Garden** shows your beds, pots, pot gardens, house, sheds, paths, fences and trees, with the aerial photo or traced plan, the ruler and the sun map. Plants no longer show there. **Plan what to grow** takes you to Grow.
- **Grow** opens on your beds a month at a time, without the photo underneath. Pick a month under the beds:
  - Plants show at their stage: a small sprout while young, the plant once grown, with a dot when it's flowering or ready to pick. Each plant will show its illustration once it has one.
  - Plants only planned are faded with a dashed edge; planted ones are solid.
  - **Beds / Year** switches to the year timeline (it moved here from Garden).
- The panel beside the beds lists:
  - **Still to place** and **All placed**: how many of each plant you want, how many are planned and how many are planted.
  - **Suggested for your family**: what to grow, with how many plants and about how many kg a year, from your household's answers. Choose a taste, about half or as much as you can.
  - **Add another plant** from the plant library.
  - **In the garden** that month: tick each planting once it's in the ground. One whose day has passed without a tick says "Due: is it in?".
- **Drag a plant onto a bed** (or pick it up and tap the bed): what you still need goes in on the bed's 10 cm grid at the plant's spacing, nearest where you dropped it, as many as fit. If it can't go in during the month shown, it's planned for its next planting time, and the message says when.
- **Drop a plant on a pot garden** and each plant gets its own new pot, sized for that plant.
- The Picture view's shadows by time of day are gone; the sun map on Garden still shows sun hours. Its to-pick and in-flower lists are in the planner's panel.
- On a phone, Grow is as before for now.

## Unreleased: ready for illustrations

- Plants can now have illustrations. Where a plant has one, its tile shows it; everywhere else shows the icon as before. None are in yet: `docs/ILLUSTRATIONS.md` has the style, a prompt for each of the 57 food plants, and how to add them.
- Fixed: plants that don't grow in pots (asparagus, sweet corn) said "Needs a pot at least 999 cm across" when your garden was pots. They now say "Doesn't grow in a pot".

## Unreleased: the sun map

- **Sun map** in the garden tools (big screens) colours every part of the plot by its hours of direct sun, for midsummer, spring and autumn, or midwinter. It uses your postcode and the house, fences, sheds, trees and tall crops on the map.
- It numbers the sunniest open ground, spread apart, as places for a new bed or pot garden. A key gives the hours, and what does well with them.

## Unreleased: room left in your garden

- **Tell me what I need** now also works from the garden you have. When your open garden has a pot garden with room, a card says how many more pots fit, and which crops they'd add: the foods your garden covers least, up to 4 pots each, with about how many kg a year.
- **Add them** puts the new pots in, planted (or ready for when each crop's season comes).

## Unreleased: costs and savings

- The Shed has a **Costs and savings** card:
  - What you've **spent**: type a cost beside any ticked item, or add your own ("Hose fittings").
  - What you've **picked so far** at shop prices, and what this year's plantings should **still give**.
  - **When it pays for itself**, from the value picked so far and to come.
  - The **best value for the room**: crops by dollars per square metre.
- Values use the prices you pay where you've set them, otherwise rough shop prices, and draft yield figures.

## Unreleased: beds open in place, and new planting tools

- On a big screen, opening a bed ("Lay out plants here", or dropping a plant on it while planting) now opens it inside the garden page, with **back to the whole garden**, instead of going to a separate screen.
- **Planting tools** when you pick a plant from the tray in a bed:
  - **One at a time:** tap where it goes.
  - **A row:** drag a line across the bed, and the plants space themselves along it.
  - **Fill the bed:** as many as fit, clear of what's already growing then.
- **While you drag a plant,** its circle turns amber when it's crowding a neighbour and red when it overlaps badly or leaves the bed, before you let go. It also catches into line with nearby plants, with a guide line.

## Unreleased: pot gardens you can manage

- Select a pot garden on the map to see how many pots it holds, how many are planted, and how many more 30 cm pots would fit.
- **Add pots:** pick how many and what size; they're packed in rows with room to reach between them, as many as fit.
- **Its pots:** listed by plant or by size. Tap one to select it on the map.
- Select a pot to make it **a size smaller or bigger**, or **empty it**: what's growing is pulled out from today and anything still to go in is dropped. To swap a plant, empty the pot and drag the new one on.
- Fixed: after Make my garden, the big-screen garden page opened in a planting mode with no way out, so tapping a pot opened its bed editor instead of selecting it.

## Unreleased: Home

- **Today is now Home.** It opens with a greeting and the season ("Summer in postcode 3178"), then four tiles you can tap:
  - **Picked:** how much you've picked in the last 12 months.
  - **Saved:** what that would have cost at the shop, at the prices you pay, or rough shop prices if you haven't set any.
  - **Your veg:** how much of your family's vegetables the garden covers.
  - **Shed:** how many things are still to get.
- Jobs, ready to pick and the week ahead are as before, with a tip for the season beside them.
- The sidebar and phone tabs now read **Home, Garden, Grow, Shed, Learn** (Plan is now Grow).

## Unreleased: the picture view

- The garden page on a big screen has a third view, **Picture**, beside Map and Year. It shows the garden as it looks in the month picked:
  - Plants at their size: small when they go in, full size by the first pick, with flowers and fruit marked. Beds are bare after harvest.
  - Shadows from the house, fences, sheds, trees and tall crops for the morning, midday or afternoon. Each bed shows its sun hours for the season.
  - A play button steps through the year a month at a time.
  - Beside it, that month's **To do** (grouped by job), **To pick** and **In flower** (flowers bring pollinators).
- It's for looking only: editing stays in Map.

## Unreleased: two ways to start

- After the welcome questions (finished or skipped), a new screen offers two ways in: **Map my garden** (draw it, trace a plan or find it on an aerial photo) or **Tell me what I need** (start from the food you want). **Not yet** goes to Start here as before. The welcome's last button now says Done.

## Unreleased: Tell me what I need

- **Tell me what I need** (a card on the Plan page, and a button on Your gardens) starts from the food you want instead of the space you have:
  - Pick how much of what your family eats to grow (a taste, about half, as much as we can), where (pots, beds or a mix) and roughly how much space.
  - It works out what you need: pots by size and 1.2 m raised beds, with each food's plants, how many rounds a year, and about how many kg they'd give.
  - With a space set, it cuts the crops that give least for their room first (herbs last) and says what it cut.
  - **Make my garden** builds it on the map: the beds in a row, a pot garden with the pots packed in it, everything planted. The Shed then lists what to buy.
- Small crops sown as a patch (lettuce, coriander, radish) now fit in a round pot: the patch is the biggest square inside it. Before, they wouldn't go in a pot at all.

## Unreleased: the Shed

- **Shed** (in the sidebar, and a card on the Plan page) lists what to get for your garden as planned:
  - **Plants and seed**, by when they go in: seedlings, a packet of seed, seed potatoes, garlic cloves, crowns or trees. Seed for punnets is due by the day it's sown.
  - **Pots and mix**: the pots, grow bags and window boxes on your map by size, potting mix in litres and 25 L bags, and garden mix for the raised beds if they're new.
  - **Supports and netting**: stakes or a trellis for the crops that need them, and netting or fruit-fly bags.
- Tick what you already have; ticks are kept with your plan. **Copy the list** puts what's left on the clipboard (or opens Share on a phone) to take shopping.

## Unreleased: Today, Plan and Learn on bigger screens

- On a computer or tablet:
  - **Today** has two columns: today's and this week's jobs and what's ready to pick on the left; coming up, your own jobs and the journal on the right.
  - **Learn** has the beginner course and how-tos on the left, and crop guides (with search) and tips on the right.
  - **Plan** now fits beside the sidebar, where it used to run off the right-hand edge.
- Phones are unchanged.

## Unreleased: garlic in autumn, and chilli

- **Garlic** is now only suggested for planting from the start of your postcode's autumn into winter, never in spring or summer. Before, it could be planted in any week in Melbourne. Sources say garlic needs a cool growing season, and late plantings give small bulbs.
- **Chilli** is in the catalogue (draft, not yet checked): how to start, space, water and feed it, pests and problems (fruit fly, mites, aphids, blossom end rot, nematodes, heat), and harvest. It's treated as a short-lived perennial that can be cut back after cropping.

## Unreleased: Plan my year

- **Plan my year** (in the plants panel) plans the next four seasons in one go. Each season gets what it still needs, so crops follow each other through each bed as the ones before come out (for example potato, then snow peas). The usual rules apply: tall plants to the south, keeping a family out of the same ground, pots in pot gardens for what's left.
- One summary of what went in, season by season, with one Undo. If a season runs out of room, it says which and offers a new bed.
- In the Year view, moving a crop later also moves the crops planted after it in the same ground. Each still has to start within its planting window, or nothing moves.

## Unreleased: planning by season

- The plants panel on the garden workspace now plans **by season**. Seasons are worked out from your postcode's own climate: summer and winter are the warmest and coldest 13 weeks, with spring and autumn between. Chips for the next four seasons sit at the top, and the month you pick under the map also chooses its season.
- Counts are for that season: "1 of 1" means one is growing at some point in the season. A summer zucchini no longer counts towards next winter, and a crop that's still in the ground counts for each season it's growing in.
- Crops that can't grow that season move to **Out of season**, with when they can next go in. "Later this season" shows those whose planting day comes later in the season. "Growing this season" shows what's covered.
- **Fill my garden** fills for the season you're looking at, so filling in winter plants only what can go in during winter.

## Unreleased: the garden's year

- **Map | Year** in the garden workspace (bigger screens). **Year** shows each bed and pot as a row across the next twelve months. Each crop is a bar from going in to coming out, with ×count, and crops that overlap in time sit one above the other.
- **Free stretches** (four weeks or more with nothing in a bed) show as "+ Free" blocks. Tap one for crops that can go in early in the gap and give a first pick before it ends, from a different family to the crop before (rotation), with your plan's plants first. Pick one to fill the bed with it from its first good day.
- **Tap a bar** to move it a week earlier or later (only within its planting window for your postcode), open the bed, or take it out, with Undo.
- **Tap a month** at the top to see the map in that month.

## Unreleased: drag and drop plants

- **Drag from the plants panel** onto a bed or pot, or onto a **pot garden**, where it gets a new pot of the right size near where you drop it. Tapping a plant, then a pot garden, does the same.
- **Move plants on the map:** tap a bed to select it, then drag one of its plants into another bed or a pot garden. Dropped off the beds, it's taken out. Each move says what happened, with Undo, even while a bed is selected.
- A move that won't work (no room, pot too small, out of season) leaves everything where it was and says why.

## Unreleased: pot gardens, Fill my garden, and a new bed when there's no room

- **Pot garden:** a new thing to draw (a balcony, a back step, some paving). Fill my garden adds pots to it for whatever doesn't fit in your beds, one plant to a pot. Each pot is the smallest standard size (25 to 70 cm) that meets the plant's minimum, packed in rows with a 10 cm gap to reach between them.
- **Fill my garden** (was Fill my beds): fills the beds first, then the pot gardens. Undo takes back the plants and the pots it added.
- **Not enough room?** It lists what's left and offers a new raised bed sized for it (1.2 m wide, as long as needed), which it then fills. Or draw a pot garden instead.
- Fixed: a plant whose row spacing is wider than its minimum pot (mint, zucchini, capsicum) was refused by a pot big enough for it. A pot holds one plant, so only its minimum pot size counts.

## Unreleased: the garden workspace on bigger screens

- On a computer or tablet the garden opens as a workspace:
  - **tools on the left:** everything you can add, as drawing tools; the ruler; what's under the map; the snapping switches;
  - **the map in the middle**, with a **month picker** underneath;
  - **on the right**, whatever you've selected or are drawing, or otherwise the **plants panel**.
- **Month picker:** the next twelve months. The map shows what's in the ground in the month you pick, and plants picked up go in from then.
- **Plants panel:** each plant in your plan, with how many to plant and how many are in, grouped into "Plant now", "Later in the year" (with when it can next start) and "All in". Pick one up and tap a bed: each bed shows how well it suits it. Fill my beds and Undo are there too.
- **Follow on in the same ground:** crops coming out that month, with quick crops from a different family to plant after them in the same spot.
- **Add another plant:** search the catalogue and add plants beyond what your family's needs worked out; − and + set how many you want.

## Unreleased: a dashboard on bigger screens

- On a computer or tablet (1024 px and wider), a sidebar replaces the bottom tab bar. It holds Today, Garden, Plan and Learn, then Your gardens, Your family's year, Your own plants, Settings and Sign out, and shows the garden you're in with its postcode. Phones keep the tab bar.

## Unreleased: odd-shaped beds, and reshaping drawn shapes

- **Odd-shaped beds:** draw a raised bed or garden plot with the pen (an L, a curve along a fence, a corner bed). Auto-arrange and Plant your beds fill the shape itself: no plants in the notch, nothing hanging over an inside corner. Sun and shade are sampled inside the outline.
- **Reshape anything you drew:** tap it, then drag a corner to move it, tap or drag a + in the middle of a side to add a corner, or pick a corner and choose Remove corner (or press Delete).
- Overlap warnings follow the real outline, so a pot in the notch of an L-shaped bed isn't flagged.

## Unreleased: find my plot on an aerial photo

- **Find my plot** (the picture button on the map, or "Find my plot or trace a plan" on an empty map): type your address and the map jumps there with an aerial photo underneath (Esri World Imagery, Nearmap aerials in the cities). Tap your house to pin your garden there. The photo is true to size and north up, so beds drawn over it come out the right size without setting a scale.
- Choose how see-through the photo is, hide it, **move it** to line up with what you'd already drawn, find again, or remove it. It turns with the map when you turn north.
- Your address goes to Esri only to find it. PlantKeeper keeps the spot you tapped, not the address.
- Switched on once the Esri key is set up (docs/DEPLOY.md). Until then, the sheet says so and pictures of plans still work.

## Unreleased: measure and snap on the garden map

- **Distance lines:** while you drag or size a bed, dashed lines show the gap to the nearest thing on each side, such as the path between two beds or how far a bed is from the fence. It snaps as you drag, so what you see is where it lands.
- **Snapping menu** (the magnet on the map): switch snapping to the 10 cm grid, to other shapes' edges and corners, and the pen's right angles on or off. Hold Ctrl to place one thing freely. Drawn corners and box ends catch on other shapes' corners nearby.
- **Ruler:** drag on the map to measure. Measurements stay until you clear them or put the ruler away.

## Unreleased: draw your garden by dragging, and with a pen

- Garden map: pick what to add, then **drag it out on the map** from corner to corner (across, for pots, grow bags and trees). Hold Shift for a square, Alt to draw from the middle. "Add one at a typical size instead" still works.
- **Pen** for the house, a shed or a path: tap each corner. Sides snap square and to 10 cm (hold Ctrl for a free corner), and tapping the first corner closes the outline, so an L-shaped house is easy. **Fences** are drawn as a line along the boundary.
- **Side lengths** show while you draw and on whatever is selected.
- **Keep its shape**: a lock in the size sheet, so a new width brings the length along.
- Sun and shade count drawn houses and fences.

## Unreleased: trace over a plan of your garden

- Garden map: **Trace a plan** (the picture button on the map, or "Trace over a plan" on an empty map). Add a site plan, a sketch or a satellite screenshot and it lies under the map. Drag it to move it, drag a corner to size it, and drag the round handle to turn it. Choose how see-through it is (25%, 50%, 75% or solid) and lock it in place, then draw your beds over it.
- **Set the scale:** tap both ends of a length you know, like a wall of the house, and type how long it really is. The picture is then true to size.
- **North:** turn the map's north arrow to match your plan, in 5° steps. Sun and shade estimates follow it.
- Pictures are shrunk before upload, kept in your account (Cloud Storage), and deleted with the garden or the account. Adding a picture works in the web app for now.

## Unreleased: 3D models for agapanthus, gaura, hellebore, roses, camellia and five new plants (catalogue)

- Catalogue: dwarf agapanthus, gaura, hellebore, floribunda and hybrid tea roses, sasanqua camellia and lilly pilly (both with clipped round and square shapes), tussock-grass, daylily, catmint and loropetalum now name their garden bed planner 3D models (`look.model`).

## Unreleased: reference photos for the 12 Melbourne plants (catalogue)

- Catalogue: the 12 Melbourne garden plants (hydrangea, catmint, seaside daisy and the rest) now carry a Wikimedia Commons reference photo (`look.photo`) with its credit, like the other plants.

## Unreleased: twelve more garden plants (catalogue)

- Catalogue: hydrangea, catmint, seaside daisy, lamb's ears, Japanese windflower, daylily, Japanese maple, loropetalum, common tussock-grass, coneflower, lilly pilly and Magnolia 'Little Gem': popular Melbourne garden plants with look data for the garden bed planner. Drafted by Claude from RHS, Botanic Gardens SA Plant Selector+ and ASPCA; unverified, no reference photos yet.

## Unreleased: reference photos for 102 plants (catalogue)

- Catalogue: 102 of 103 plants now carry a reference photo from Wikimedia Commons (`look.photo`), each under CC0, public domain, CC BY or CC BY-SA, with its author and licence for the credit. Images are Commons' 500 px thumbnails (Commons only serves standard thumbnail widths). Perennial basil has no photo yet.

## Unreleased: reference photos field (catalogue)

- Catalogue: records can carry a reference photo from Wikimedia Commons (`look.photo`: file page, image, author and licence) for the garden bed planner to show with its credit. No photos are filled in yet.

## Unreleased: 3D models for English box, westringia, murraya and lemon myrtle (catalogue)

- Catalogue: English box, westringia, murraya and lemon myrtle now name their garden bed planner 3D models (`look.model`), with clipped shapes (`look.model.shapes`: square for English box; round and square for the other three).

## Unreleased: 3D models for Mexican sage and foxglove (catalogue)

- Catalogue: Mexican sage and foxglove now name their garden bed planner 3D models (`look.model`).

## Unreleased: 3D models for society garlic, chives, garlic chives and lemongrass (catalogue)

- Catalogue: society garlic, chives, garlic chives and lemongrass now name their garden bed planner 3D models (`look.model`).

## Unreleased: 3D models for echeveria, bromeliad and French lavender (catalogue)

- Catalogue: echeveria, bromeliad and French lavender now name their garden bed planner 3D models (`look.model`).

## Unreleased: 3D models for clivia and agave (catalogue)

- Catalogue: clivia and Agave attenuata now name their garden bed planner 3D models (`look.model`).

## Unreleased: 3D models for dianella, liriope and mondo grass (catalogue)

- Catalogue: dianella, liriope and mondo grass now name their garden bed planner 3D models (`look.model`).

## Unreleased: elephant ears and golden cane palm (catalogue)

- Catalogue: elephant ears (Alocasia brisbanensis, the native cunjevoi) and golden cane palm, for the garden bed planner, with their 3D model ids. New source: Royal Botanic Gardens Victoria's HortFlora (CC BY 4.0).

## Unreleased: red-flowered dark canna (catalogue)

- Catalogue: a red-flowered, black-leaved canna (like 'Black Knight') for the garden bed planner, with its 3D model id.

## Unreleased: hedge plants and bird of paradise size (catalogue)

- Catalogue: `look.clippable` marks plants that take formal clipping (both box, murraya, westringia, sasanqua camellia, lemon myrtle, star jasmine), and `look.model.shapes` lists a model's clipped shapes, for the garden bed planner.
- Catalogue: bird of paradise's height and spread are now the full-size plant's (1.5 to 2 m), not a dwarf form's.

## Unreleased: better onion and coriander timing

- Onions are now suggested only from late summer through winter, while the days are getting shorter, instead of all year. Northern gardens keep their earlier season.
- Coriander is no longer suggested into the hottest weeks, when it bolts.

## Unreleased: pests and problems

- Each plant's page now has **Pests and problems**: the common pests, diseases and growing problems for that plant in Australia, what they look like, what to do and how to prevent them. They're drafts, labelled "Unverified data" until checked.

## Unreleased: tidier Plan tab

- The Plan tab no longer shows the old single-bed summary ("36 of 32 squares") once you've drawn beds. Plant your beds takes its place.
- The browser tab now says PlantKeeper.

## Unreleased: plant your beds from the garden map

- **Plant your beds** on the garden map: your chosen plants sit in a tray showing how many are in a bed so far. Pick one up and every bed lights up green, amber or grey, with a short reason such as "8 h sun, room for 3" or "too shady in winter". Tap a bed, or drag the plant onto it, to put it in. Undo takes it back.
- **Fill my beds** puts everything left into the best beds at once.
- Step the planting date on to see which beds are free later in the year, after their summer crops finish.
- The Plan tab's "Plant in" bed picker is gone: its card now opens the garden map. Tapping a bed with nothing picked up still opens the bed to place plants exactly, and its tray now counts plants across the whole garden.

## Unreleased: family amounts from ABS figures only

- Feed my family and Your family's year now estimate what a household eats from Australian Bureau of Statistics figures alone, with rough shares for each food. The numbers are a little different and less precise than before.

## Unreleased: sun checks by season

- When a bed's sun comes from the garden map, the plan's sun check now uses the season each crop grows in. A winter crop behind the house is flagged even if the bed gets plenty of sun in summer. Sun hours you type yourself still win.

## Unreleased: which onions to grow

- Onion's page now says which kind to buy for where you live: short-day varieties in the north, intermediate in the south.

## Unreleased: the five new plants in Feed my family

- Feed my family and Your family's year now count cauliflower, fennel, eggplant, onion and rockmelon. Their amounts are rough estimates for now.

## Unreleased: five more plants

- **Cauliflower, fennel, eggplant, rockmelon and onion** are in the catalogue, with planting times for your postcode, care jobs, harvest signs and neighbours. They're drafts, labelled "Unverified data" until checked. Fennel's page notes that common fennel is a declared weed in Tasmania and a weed elsewhere: cut off its flower stems so it never seeds.

## Unreleased: better shade estimates

- On the garden map, a tree can be marked **Bare in winter**, so it lets the winter sun through to your beds.
- Fruit trees, corn and other plants taller than 1.5 m now shade the beds behind them in the sun estimate. Deciduous fruit trees let the winter sun through.

## Unreleased: corn, broccoli and cabbage in Feed my family

- Feed my family and Your family's year now count sweet corn, broccoli and cabbage. Their amounts are rough estimates for now.

## Unreleased: shared plant catalogue

- Nothing changes on PlantKeeper's screens. Behind them, the plant catalogue now also holds 44 ornamentals and how every plant looks through the year, for PlantKeeper's sister app, a 3D garden bed planner. All of it is draft data, labelled "Unverified data" until checked.

## Unreleased: three new plants

- **Sweet corn, broccoli and cabbage** are in the catalogue, with planting times for your postcode, care jobs, harvest signs and neighbours. They're drafts, labelled "Unverified data" until checked.

## Unreleased: more yield figures

- Forecasts and Feed my family now cover cucumber, zucchini, lettuce, silverbeet, kale, garlic, spring onion, basil and parsley too. Bean and snow pea figures were revised: snow peas had been too low.

## Unreleased: Learn diagrams

- Simple drawings in four how-tos: pinching out, tying in with a figure eight, hand pollinating, and thinning seedlings.

## Unreleased: shade on the garden map

- **Sun from your map:** select a bed or pot to see about how many hours of direct sun it gets in midsummer, spring and autumn, and midwinter. It's worked out from your postcode and the house, fences, sheds and trees you've drawn, and it names what shades it. "Use 6 h" fills in the bed's sun hours, which the plan checks use.
- **Heights:** houses, fences, sheds and trees now have a height for the shade they cast. A typical one is assumed until you change it.

## Unreleased: climate

- The chill check now also shows your area's **chill portions** (the Dynamic model), which judges mild coastal winters better than chill hours.
- French Island (3921) now has its own climate instead of Melbourne's stand-in.

## Unreleased: delete my account

- **Delete my account** (About us › Your account): removes your plan, gardens, plants, jobs, journal and harvests, then your sign-in. It says first that the older PlantKeeper app's sign-in ends too. You confirm by typing DELETE, and if you signed in a while ago you're asked to sign in again first.
- The same screen opens from a web link (the site address with `?delete`), for the app stores' deletion requirement.

## Unreleased: fixes

- Reopening the app on something that no longer exists (a bed or garden deleted on another device, a removed plant or lesson) no longer shows a blank page: it goes back to the nearest screen that still makes sense.

## Unreleased: M6 Feed my family

- **Feed my family** (from the Plan page): how much of your vegetables and fruit your garden covers over the next 52 weeks, always as a range. Beginners see the low end, and a week's glut doesn't count toward another week's gap.
- **A weekly chart** of what you eat against what the garden gives, split into the harvest you'll eat and what's beyond your need. Tap a week for its numbers.
- **To cover more:** the biggest gaps, with how much ground to add and the next date you can plant it where you live. Crops without yield figures are named rather than guessed.
- **More than you'll eat:** surplus weeks by crop, with a nudge to share, swap or preserve, or to spread plantings out.
- **By food:** what you eat and what the garden covers, food by food.
- **How did we do?** When a picking season ends, the Harvests page asks whether our estimate of how much your family eats was too much, about right or not enough. Your answers tune the estimate.

## Unreleased: M5 Harvest log and yields

- **Log a harvest** in one tap (50 g, 100 g, 250 g, 500 g, 1 kg) or type a weight ("450 g", "1.2 kg"). You can log from Today's "Ready to pick", from a plant's sheet in the bed editor, or from the Harvests page.
- **What to expect:** each planting shows what you've picked and what it should give, as a range. Beginners see the low end ("expect at least 4.5 kg"), so the app never over-promises.
- **Harvests page** (from Today): your total for the last 12 months and each crop's harvest against its forecast, plus recent entries you can remove.
- **It learns from you.** Once a planting's picking is over, what you picked tunes that crop's future forecasts. It moves only gently until there are a few seasons of your own figures.
- Only 13 of the 48 plants have a yield figure so far. The rest say "no yield figure yet" and still count what you pick.

## Unreleased: M4 Learn

- **A Learn tab** next to Today, Garden and Plan.
- **Beginner course:** 12 short lessons (starting small, choosing a spot, soil and compost, what to grow first, seeds or seedlings, watering, feeding, mulch, pests, harvesting, saving seed, through the year). Mark each one done; your progress is saved with your plan and shows as "3 of 12 read".
- **How-tos** for every kind of job on Today, step by step. Each job on Today links to its how-to, and so does each care task on a plant's page.
- **Crop guides:** every plant in the catalogue, with search. A plant's page now lists common mistakes too.
- The beginner tips are all in Learn as well.
- Lessons and how-tos are drafts until a person checks them, and are labelled "Unverified data" like the plant details.

## Unreleased: M3 Today and journal

- **Today.** This week's jobs from the plants in your beds and your climate: sow, plant out, water, feed, stake, pinch out, pick and pull out. Jobs are grouped by bed, so it's "Water tomato and basil in the raised bed", not one line per plant. Tap a job for how and why.
- **Tick, snooze, skip.** Tick a job off (with undo), snooze it to tomorrow, in 3 days or next week, or skip it if it's optional. Jobs more than two weeks old drop off on their own, so the list never piles up.
- **Ready to pick** shows what's in its picking window now.
- **Your own jobs.** Add jobs like "Turn the compost", once or every week or two, for the whole garden or one bed.
- **Journal.** Jot down notes and problems for the garden, a bed, or one plant (from its sheet in the bed editor). Text only for now.
- **A tab bar** (Today, Garden, Plan) under the main screens, with a count of what's due. Today is home once your garden has plants.
- No reminders on the web yet: phone notifications come with the phone apps.

## Unreleased: M2 plants in areas

- **Put plants in your beds.** Open a bed or pot to see it to scale with its plants. Each plant shows a circle as wide as it needs. Small crops like carrots and radishes go in as a patch, with how many plants it holds. Tap a plant in the tray, then tap the bed (or drag it in). Drag plants around, pin the ones you want to keep, and resize patches.
- **Auto-arrange.** Fills the empty ground with the plants in your plan. Tall plants and climbers go on the south side so they don't shade the rest, and thirsty plants go together. Pinned plants stay where they are. With "Spread out" on, crops go in as batches a few weeks apart. It tells you what didn't fit.
- **Plan health.** Live checks as you place plants:
  - plants too close together or outside the bed
  - patches sown too thickly
  - too little sun for the plant
  - short plants on the south side of tall ones
  - dry-loving and thirsty plants together
  - neighbours that grow badly together
  - planting at the wrong time or into frost
  - pots too small
  - the same family in the same spot within 3 years
  - empty ground after a one-off harvest, with what to plant next

  Plants with a problem are outlined red (fix) or amber (check).
- **Through the year.** Step the bed forward two weeks at a time to see what's in it then, and what's going in soon.
- **What next in that spot.** When a crop like radish or garlic comes out, the plant's sheet suggests what to follow it with, and puts it in the same ground.
- The garden map draws today's plants inside their beds. The plan's "Lay out in" is now "Plant in", and "Open the bed" replaces the squares layout.
- The plants you'd already chosen are placed in your bed for you the first time you open the app.

## Unreleased: M1 gardens and areas

- **Your gardens.** Keep more than one garden (the back yard, the balcony, Mum's place), each with its own map. Add, rename or delete them from Start here.
- **The garden map.** Draw your garden to scale: raised beds, plots, pots, window boxes, grow bags, trellises and fruit trees, plus the house, fences, paths and sheds around them. Drag to move (it snaps to 10 cm and lines up with other beds), drag a corner to resize, turn with the round handle, or type exact sizes in centimetres. Pinch or scroll to zoom, undo and redo, and arrow keys nudge on a computer. Overlapping beds or pots are outlined in red.
- **Plans use your real beds.** "Lay out in" picks which bed or pot the plan arranges plants in, at its real size.
- Your old bed, pots or window box move into "My garden" the first time you open the app.
- The setup screen's bed/pots/windowsill picker is replaced by "Draw your garden".

## Unreleased: D1 plant database foundation

- **Sign in first.** The app opens on sign-in (Google or an emailed link), so your answers, prices, plants and plan are saved to your account from the start and are there on any device. Signing out clears this browser's copy (ADR 0002).
- **Harvests spread out.** With more than one planting of a crop, the plan puts them in as batches a few weeks apart (succession planting), so you're not swamped with zucchini one fortnight and have none the next. The year chart shows each batch, the jobs list says which batch to sow when, and a "Harvests: Spread out / All at once" switch turns it off.
- Trees, crowns and cuttings say "Plant mulberry" instead of "Sow mulberry direct".
- **Welcome questions** right after signing in, one per screen and skippable at every step: postcode, what you want from the garden, experience, space and renting, time, what your family eats (with how much, and what you don't like), who's at home, and pets or small children.
- **Start here**: what to plant first for your family, in three groups (a tree to plant now, easy herbs, this season's food), each with a plain reason, plus beginner tips.
- **Your family's year**: roughly how much of each food your household eats in a year, as a range, with "how we worked this out".
- **Settings › About us**: change any answer later; picks and estimates update as you go. Includes how you eat now, eating out, and what you usually pay for foods (replacing our rough prices in your own estimates).
- **Your own plants**: add a variety of a plant we have (e.g. Black Krim tomato) or a new plant, with an optional name search at the Atlas of Living Australia. Only you can see them; they're labelled "Your plant".
- **Plant detail**: care tasks with timing in plain words, harvest, permaculture roles, neighbours with how good the evidence is, safety for pets and children, and where every value came from. Drafts carry an "Unverified data" label.
- **48 plants** (up from 19), including perennial herbs, easy high-value vegetables, rhubarb, asparagus, warrigal greens, lemon myrtle, and lemon, lime, fig, mulberry, apple, feijoa, passionfruit and strawberry. A Fruit tab in the plant list.
- **Chill hours** for every postcode (winter hours at or below 7.2 °C), so fruit that needs a cold winter (apple) is flagged or left out where winters are too mild.
- Postcode 3921 (French Island) no longer shows blank temperatures; it uses the Victorian stand-in climate.
- Perennials and fruit trees are planted when they can establish, rather than being called "not suited".
- The "About SILO" link on the setup screen is underlined, so it looks like a link.
