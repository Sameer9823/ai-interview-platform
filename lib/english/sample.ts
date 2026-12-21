/** An original question bank. Each test draws a fresh selection from it (about 50 questions). */
export const SAMPLE_TITLE = "English Practice Test (question bank)";

type Q = { prompt: string; stimulus?: string; referenceAnswer?: string };
const answer = (prompt: string, referenceAnswer: string): Q => ({ prompt, referenceAnswer });
const text = (prompt: string): Q => ({ prompt });
const about = (stimulus: string, ...qs: [string, string][]): Q[] => qs.map(([prompt, referenceAnswer]) => ({ stimulus, prompt, referenceAnswer }));
const build = (phrases: string, referenceAnswer: string): Q => ({ stimulus: phrases, prompt: "Now say the sentence.", referenceAnswer });
const retell = (stimulus: string): Q => ({ stimulus, prompt: "Now retell the story in your own words." });

export const SAMPLE_SECTIONS: { taskType: string; prepSeconds: number; responseSeconds: number; drawCount: number; questions: Q[] }[] = [
  { taskType: "READING", prepSeconds: 8, responseSeconds: 30, drawCount: 3, questions: [
    text("Many people now work from home. This saves travel time, but some workers miss talking with colleagues in the office."),
    text("The city museum opens at nine every morning. Visitors can join a free guided tour at eleven, and children under ten enter without paying."),
    text("Learning a language takes patience. Practising a little every day is usually more helpful than studying for many hours once a week."),
    text("Public parks give city residents a quiet place to relax. Many parks also host free concerts and markets during the summer months."),
    text("Good sleep is important for health. Most adults need about seven to eight hours each night to stay alert during the day."),
    text("Online shopping has grown quickly in recent years. Customers like the convenience, although some still prefer to see products in a store."),
  ] },
  { taskType: "SENTENCE_REPETITION", prepSeconds: 0, responseSeconds: 15, drawCount: 12, questions: [
    "The weather is nice today.", "Please close the door when you leave.", "My brother works at a bank downtown.", "We usually have dinner together on Sundays.",
    "The new manager asked everyone to arrive early.", "If it rains tomorrow, we will move the picnic indoors.", "She has been learning to play the guitar for three years.",
    "The report must be finished before the meeting on Thursday.", "Although the roads were crowded, we reached the airport on time.",
    "He suggested that the team review the plan again before submitting it.", "Many customers prefer shopping online because it saves them both time and money.",
    "The conference was postponed until next month due to unexpected scheduling problems.", "Please sit down.", "The coffee is too hot.", "I will call you tomorrow morning.",
    "Our flight leaves from gate twelve.", "They moved to a bigger apartment last year.", "The students are preparing for their final exam.",
    "She asked whether the museum was open on Mondays.", "We need to replace the old computers before the end of the year.",
    "If you have any questions, please contact the front desk.", "The company announced that it would open three new offices next spring.",
    "Despite the heavy traffic, most employees arrived before the meeting began.", "He explained that the delay was caused by a problem with the delivery system.",
  ].map(text) },
  { taskType: "SHORT_ANSWER", prepSeconds: 0, responseSeconds: 10, drawCount: 12, questions: [
    answer("What do you wear on your feet?", "Shoes or socks"), answer("How many days are in a week?", "Seven"), answer("Which season comes after winter?", "Spring"),
    answer("Where do you keep food cold at home?", "In the refrigerator"), answer("Which is bigger, an elephant or a cat?", "An elephant"),
    answer("What do people use to tell the time?", "A clock or a watch"), answer("What do you call a person who teaches students?", "A teacher"),
    answer("What is the opposite of hot?", "Cold"), answer("Where would you go to borrow a book?", "A library"), answer("How many minutes are in an hour?", "Sixty"),
    answer("What do you do with a key?", "Open or lock a door"), answer("Which month comes before March?", "February"),
    answer("What do you use to cut paper?", "Scissors"), answer("Which animal gives us milk?", "A cow"), answer("What color do you get by mixing blue and yellow?", "Green"),
    answer("Where do people go to catch a plane?", "An airport"), answer("What do you call the room where you sleep?", "A bedroom"), answer("How many months are in a year?", "Twelve"),
    answer("What do you use to see in the dark?", "A light, lamp or torch"), answer("Which is faster, a car or a bicycle?", "A car"),
    answer("What do you put on a letter before posting it?", "A stamp"), answer("What is frozen water called?", "Ice"),
    answer("Who treats sick people in a hospital?", "A doctor or a nurse"), answer("What do you open to look at the weather outside?", "A window"),
  ] },
  { taskType: "SENTENCE_BUILD", prepSeconds: 0, responseSeconds: 15, drawCount: 10, questions: [
    build("the red car / is parked / outside the shop", "The red car is parked outside the shop."),
    build("after the meeting / we went / to lunch", "After the meeting we went to lunch."),
    build("my sister / lives in / a small town", "My sister lives in a small town."),
    build("because it was raining / we stayed / at home", "We stayed at home because it was raining."),
    build("the teacher / handed out / the new books", "The teacher handed out the new books."),
    build("every morning / he walks / to the station", "He walks to the station every morning."),
    build("the store / closes early / on holidays", "The store closes early on holidays."),
    build("when the phone rang / she was / reading a letter", "She was reading a letter when the phone rang."),
    build("the engineers / are testing / the new bridge", "The engineers are testing the new bridge."),
    build("if you finish early / please help / your colleagues", "If you finish early, please help your colleagues."),
    build("the children / are playing / in the garden", "The children are playing in the garden."),
    build("on weekends / my parents / visit their friends", "On weekends my parents visit their friends."),
    build("the manager / will announce / the new schedule", "The manager will announce the new schedule."),
    build("although she was tired / she finished / the report", "Although she was tired, she finished the report."),
    build("the bus / was delayed / by heavy snow", "The bus was delayed by heavy snow."),
    build("we are looking for / a quiet place / to study", "We are looking for a quiet place to study."),
    build("the new library / opens / next Monday", "The new library opens next Monday."),
    build("before leaving the office / please turn off / the lights", "Please turn off the lights before leaving the office."),
    build("my neighbor / bought / an old farmhouse", "My neighbor bought an old farmhouse."),
    build("since the weather improved / more tourists / are visiting the coast", "Since the weather improved, more tourists are visiting the coast."),
  ] },
  { taskType: "CONVERSATION", prepSeconds: 0, responseSeconds: 15, drawCount: 2, questions: [
    ...about("Man: Are you free on Friday? Woman: I have a dentist appointment in the morning, but I am free after lunch. Man: Great, let us meet at two.",
      ["When will they meet?", "On Friday at two in the afternoon"], ["Why can the woman not meet in the morning?", "She has a dentist appointment"]),
    ...about("Woman: Did you finish the sales report? Man: Almost. I am still waiting for the numbers from the Chicago office. Woman: The client call is at noon, so please send it before then. Man: I will email it by eleven.",
      ["What is the man waiting for?", "Numbers from the Chicago office"], ["What is happening at noon?", "A client call"], ["When will the man send the report?", "By eleven"]),
    ...about("Woman: Excuse me, does this bus go to the train station? Man: No, you need the number twelve. It stops across the street. Woman: Thank you. How often does it come? Man: About every ten minutes.",
      ["Where does the woman want to go?", "To the train station"], ["Which bus should she take?", "Number twelve"], ["How often does that bus come?", "Every ten minutes"]),
    ...about("Man: I would like to change my hotel booking. Woman: Certainly. What dates are you staying? Man: I arrive on the fourth, but now I need to leave one day earlier. Woman: No problem. I have changed your checkout to the ninth.",
      ["What does the man want to change?", "His hotel booking"], ["What is the new checkout date?", "The ninth"]),
  ] },
  { taskType: "PASSAGE", prepSeconds: 0, responseSeconds: 20, drawCount: 2, questions: [
    ...about("The town library used to close at five. Last year it began staying open until nine on weekdays, because many people work during the day. Since then, the number of visitors has doubled.",
      ["Why did the library change its hours?", "Because many people work during the day"], ["What happened after the change?", "The number of visitors doubled"]),
    ...about("Last summer the city planted two thousand trees along its main streets. Residents were asked to water the young trees each week. By autumn, most of the trees had survived, and several neighborhoods asked for more.",
      ["What were residents asked to do?", "Water the young trees every week"], ["What did some neighborhoods ask for?", "More trees"]),
    ...about("A small bakery in the village decided to start selling bread online. At first only a few customers ordered, but after a month deliveries had tripled. The owner then hired two drivers to keep up with demand.",
      ["What did the bakery start doing?", "Selling bread online"], ["Why did the owner hire drivers?", "To keep up with demand"]),
    ...about("Every Saturday, volunteers meet at the river to collect rubbish from the banks. Last month they filled more than eighty bags. The group hopes more people will join them after the school holidays.",
      ["What do the volunteers do on Saturdays?", "Collect rubbish by the river"], ["What does the group hope for?", "That more people will join them"]),
  ] },
  { taskType: "STORY_RETELLING", prepSeconds: 10, responseSeconds: 40, drawCount: 2, questions: [
    retell("Maria went to the station to catch a train to her sister's home. She got on the first train she saw, but after twenty minutes she realized it was going to the wrong city. She got off at the next stop, asked a guard for help, and took a train back. She arrived two hours late, but her sister was still waiting with dinner."),
    retell("A baker named Tom noticed that his shop was quiet on rainy days. He decided to give a free umbrella to every customer who bought bread. Soon people began visiting even when it rained, and by the end of the month his sales were higher than ever."),
    retell("Ahmed lost his wallet on the way to work. He retraced his steps and asked at a nearby cafe, where a waiter had found it. Ahmed thanked him and left a large tip before running to catch the next bus."),
    retell("Lena planned a surprise party for her friend. She hid the decorations at a neighbor's house and invited everyone by message. When her friend arrived, the whole room shouted, and she was so surprised that she dropped her bag."),
  ] },
  { taskType: "OPEN_OPINION", prepSeconds: 0, responseSeconds: 40, drawCount: 2, questions: [
    "Do you think companies should let employees work from home? Give reasons for your answer.",
    "Some people prefer to live in a big city, and others prefer a small town. Which do you prefer, and why?",
    "Is it better to study alone or with a group? Explain your opinion.",
    "What is the most useful skill a person can learn, and why?",
    "Do you think cities should ban cars from their centers? Give reasons.",
    "Describe a person you admire and explain why.",
  ].map(text) },
];
