/* One page for each topic a campaign can have. "name" is the word saved in the database. */
const t = (slug, name, title, art, icon, best, length, moments, titles, avoid) => ({ slug, name, title, art, icon, best, length, moments, titles, avoid });
export const TOPICS = [
  t('podcast', 'Podcast', 'Podcast clips', 'mic', 'Mic', 'TikTok, Shorts and Reels', '30 to 60 seconds',
    [['The turn in a story', 'Start one sentence before everything changes.'], ['Two people disagree', 'Keep both voices, so it stays fair.'], ['The guest gets honest', 'A quiet voice often holds people better than a loud one.'], ['One strong rule', 'Something the listener can repeat at dinner.']],
    ['The best stories from my podcast', 'Honest moments with my guests', 'One idea from each episode'], ['Starting with the intro music', 'Names without a face or a caption', 'Clips that need the whole episode']),
  t('gaming', 'Gaming', 'Gaming clips', 'game', 'Gamepad2', 'TikTok, Shorts and X', '15 to 40 seconds',
    [['The win nobody expected', 'Show the score or the health bar first.'], ['The big fail', 'Fail clips get shared more than perfect ones.'], ['Chat was right', 'Put the chat message on the screen.'], ['A trick others can copy', 'Show the buttons or the place on the map.']],
    ['Funny moments from my streams', 'Clip my closest wins', 'Best chat moments of the week'], ['Long walks between fights', 'Story spoilers without a warning', 'Game music that gets muted']),
  t('music', 'Music', 'Music clips', 'music', 'Music', 'TikTok, Reels and Shorts', '10 to 30 seconds',
    [['The first line of the chorus', 'Begin right on the word.'], ['The crowd sings back', 'Turn the sound of the room up.'], ['How it was made', 'A beat that grows layer by layer.'], ['The story of one line', 'Why did you write it?']],
    ['Use the chorus of my new song', 'Live moments from my tour', 'Studio moments fans never see'], ['Other songs over the music', 'Shaky video with bad sound', 'Leaving out the song name']),
  t('business', 'Business', 'Business clips', 'chart', 'BriefcaseBusiness', 'LinkedIn, Reels and Shorts', '30 to 90 seconds',
    [['A mistake that cost money', 'Say the number in the first line.'], ['One clear step', 'Something a viewer can do before lunch.'], ['A customer in their own words', 'It says more than any ad.'], ['A question from the room', 'If one person asked, many wonder.']],
    ['One tip from each of my talks', 'Lessons from building my company', 'Short answers to big questions'], ['Promises about income', 'Words only insiders know', 'Slides nobody can read on a phone']),
  t('comedy', 'Comedy', 'Comedy clips', 'laugh', 'Laugh', 'TikTok, Reels and Shorts', '15 to 45 seconds',
    [['The fastest joke', 'Set up and punch line in ten seconds.'], ['Talking to the crowd', 'Keep the question and the answer.'], ['The face after the joke', 'Half a second is enough.'], ['The joke that failed', 'How someone saves it is often funnier.']],
    ['The best jokes from my show', 'Crowd moments from my tour', 'Sketches cut for phones'], ['Giving away the end in the caption', 'Waiting for the laughter to stop', 'Jokes that turn mean without the start']),
  t('sports', 'Sports', 'Sports clips', 'ball', 'Trophy', 'TikTok, Shorts and X', '10 to 40 seconds',
    [['The second before', 'Show the run, not only the goal.'], ['The bench goes wild', 'People watch faces.'], ['One drill', 'From the start to the end, no talking.'], ['The talk at half time', 'Short, loud and honest.']],
    ['Best moments from our season', 'Training tips in 30 seconds', 'Clip my match reviews'], ['TV pictures you have no rights to', 'A result without the date', 'Slow motion for the whole clip']),
  t('education', 'Education', 'Learning clips', 'book', 'GraduationCap', 'Shorts, TikTok and Instagram', '30 to 60 seconds',
    [['The moment it makes sense', 'Start with the wrong idea, then fix it.'], ['One picture that explains it', 'A drawing beats three sentences.'], ['A fact you want to share', 'Say where it comes from.'], ['A small test', 'Ask, wait a second, then answer.']],
    ['One lesson from each class', 'Short answers to student questions', 'Science you can try at home'], ['Three facts in one clip', 'Leaving out where a number is from', 'Text that is gone too fast']),
  t('other', 'Other', 'More kinds of clips', 'star', 'Sparkles', 'Any app the campaign takes', '15 to 60 seconds',
    [['Before and after', 'Show the end first, then how it happened.'], ['Hands at work', 'Cooking, fixing and building work without sound.'], ['A place people dream of', 'Move slowly and say where it is.'], ['A small act of kindness', 'Let it speak. No sad music needed.']],
    ['Best moments from my travel videos', 'Recipes in 40 seconds', 'Clip my home projects'], ['Too many topics on one page', 'Filming strangers up close', 'Clips that only make sense to friends'])
];
