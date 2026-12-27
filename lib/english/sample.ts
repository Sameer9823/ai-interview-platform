/** An original practice test with 37 questions across six task types. */
export const SAMPLE_TITLE = "Sample English Practice Test (37 questions)";

type Q = { prompt: string; stimulus?: string; referenceAnswer?: string };
const answer = (prompt: string, referenceAnswer: string): Q => ({ prompt, referenceAnswer });
const repeat = (prompt: string): Q => ({ prompt });
const about = (stimulus: string, ...qs: [string, string][]): Q[] => qs.map(([prompt, referenceAnswer]) => ({ stimulus, prompt, referenceAnswer }));
const retell = (stimulus: string): Q => ({ stimulus, prompt: "Now retell the story in your own words." });

export const SAMPLE_SECTIONS: { taskType: string; prepSeconds: number; responseSeconds: number; questions: Q[] }[] = [
  { taskType: "SHORT_ANSWER", prepSeconds: 0, responseSeconds: 10, questions: [
    answer("What do you wear on your feet?", "Shoes or socks"),
    answer("How many days are in a week?", "Seven"),
    answer("Which season comes after winter?", "Spring"),
    answer("Where do you keep food cold at home?", "In the refrigerator"),
    answer("Which is bigger, an elephant or a cat?", "An elephant"),
    answer("What do people use to tell the time?", "A clock or a watch"),
    answer("What do you call a person who teaches students?", "A teacher"),
    answer("What is the opposite of hot?", "Cold"),
    answer("Where would you go to borrow a book?", "A library"),
    answer("How many minutes are in an hour?", "Sixty"),
    answer("What do you do with a key?", "Open or lock a door"),
    answer("Which month comes before March?", "February"),
  ] },
  { taskType: "SENTENCE_REPETITION", prepSeconds: 0, responseSeconds: 15, questions: [
    repeat("The weather is nice today."),
    repeat("Please close the door when you leave."),
    repeat("My brother works at a bank downtown."),
    repeat("We usually have dinner together on Sundays."),
    repeat("The new manager asked everyone to arrive early."),
    repeat("If it rains tomorrow, we will move the picnic indoors."),
    repeat("She has been learning to play the guitar for three years."),
    repeat("The report must be finished before the meeting on Thursday."),
    repeat("Although the roads were crowded, we reached the airport on time."),
    repeat("He suggested that the team review the plan again before submitting it."),
    repeat("Many customers prefer shopping online because it saves them both time and money."),
    repeat("The conference was postponed until next month due to unexpected scheduling problems."),
  ] },
  { taskType: "CONVERSATION", prepSeconds: 0, responseSeconds: 15, questions: [
    ...about("Man: Are you free on Friday? Woman: I have a dentist appointment in the morning, but I am free after lunch. Man: Great, let us meet at two.",
      ["When will they meet?", "On Friday at two in the afternoon"], ["Why can the woman not meet in the morning?", "She has a dentist appointment"]),
    ...about("Woman: Did you finish the sales report? Man: Almost. I am still waiting for the numbers from the Chicago office. Woman: The client call is at noon, so please send it before then. Man: I will email it by eleven.",
      ["What is the man waiting for?", "Numbers from the Chicago office"], ["What is happening at noon?", "A client call"], ["When will the man send the report?", "By eleven"]),
  ] },
  { taskType: "PASSAGE", prepSeconds: 0, responseSeconds: 20, questions: [
    ...about("The town library used to close at five. Last year it began staying open until nine on weekdays, because many people work during the day. Since then, the number of visitors has doubled.",
      ["Why did the library change its hours?", "Because many people work during the day"], ["What happened after the change?", "The number of visitors doubled"]),
    ...about("Last summer the city planted two thousand trees along its main streets. Residents were asked to water the young trees each week. By autumn, most of the trees had survived, and several neighborhoods asked for more.",
      ["What were residents asked to do?", "Water the young trees every week"], ["What did some neighborhoods ask for?", "More trees"]),
  ] },
  { taskType: "STORY_RETELLING", prepSeconds: 10, responseSeconds: 40, questions: [
    retell("Maria went to the station to catch a train to her sister's home. She got on the first train she saw, but after twenty minutes she realized it was going to the wrong city. She got off at the next stop, asked a guard for help, and took a train back. She arrived two hours late, but her sister was still waiting with dinner."),
    retell("A baker named Tom noticed that his shop was quiet on rainy days. He decided to give a free umbrella to every customer who bought bread. Soon people began visiting even when it rained, and by the end of the month his sales were higher than ever."),
  ] },
  { taskType: "OPEN_OPINION", prepSeconds: 0, responseSeconds: 40, questions: [
    repeat("Do you think companies should let employees work from home? Give reasons for your answer."),
    repeat("Some people prefer to live in a big city, and others prefer a small town. Which do you prefer, and why?"),
  ] },
];
