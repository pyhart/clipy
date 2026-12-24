/* The guides at /docs. Plain data, so the server can read the addresses for the sitemap too.
   A section is [heading, ...parts]. A part is a paragraph, or { ol }, { ul }, { t: rows with a head }, { tip } or { code }.
   {fee}, {payout} and {budget} are filled with the numbers from the admin panel. **bold** and [words](/address) work in every text. */

const d = (slug, title, icon, art, ...sections) => ({ slug, title, icon, art, sections });

export const DOC_GROUPS = [
  ['Start here', [
    d('what-is-clipy', 'What is Clipy?', 'Compass', 'handshake',
      ['Two kinds of people', 'Creators make long videos. Clippers cut the best parts, post them on their own pages and get paid for the views. Clipy brings them together and looks after the money in between.'],
      ['What each side does', { t: [['', 'Creators', 'Clippers'], ['Bring', 'Videos, rules and a budget', 'Time and a page'], ['Do', 'Say yes or no to each clip', 'Cut, post and send the link'], ['Get', 'New people who know them', 'Money for views']] }],
      ['Where the money goes', { ol: ['The creator pays a budget to Clipy.', 'The campaign opens and clippers send in clips.', 'The creator approves a clip and enters its views.', 'The clipper sees the money in their balance and asks for a payout.', 'Clipy sends it.'] }, 'Creators and clippers never pay each other, so nobody shares bank details with a stranger.'],
      ['What Clipy does not do', { ul: ['It does not post for you. Clippers post on their own pages.', 'It does not promise views. Some clips do well and some do not.', 'It does not sell views or followers.'] }]),
    d('create-an-account', 'Create an account', 'UserPlus', 'person',
      ['Sign up', { ol: ['Press **Start free** at the top of the site.', 'Pick **Earn by clipping** or **Get my videos clipped**.', 'Enter your name, your email and a password of at least 8 characters.', 'Open the email from us and press the link in it.'] }, { tip: 'You can switch sides later in Settings, Profile. Your campaigns and earnings stay where they are.' }],
      ['Why we ask you to confirm your email', 'You need a confirmed email before you post a campaign, send a clip or ask for money. It proves the address is yours, so a password reset can never go to someone else.'],
      ['The email did not arrive', { ul: ['Look in the spam folder.', 'Press **Send it again** in the yellow bar at the top of your dashboard.', 'Check the spelling of your email in Settings, Email and password.'] }]),
    d('first-clip', 'Your first clip', 'Rocket', 'clip',
      ['Before you begin', { ul: ['A Clipy account that clips', 'A public page on one app, such as TikTok or YouTube', 'About an hour'] }],
      ['Do this', { ol: ['Open **Find campaigns** and choose one you would watch for fun.', 'Read the rules and look at the budget left.', 'Open the videos of the creator and find one strong moment.', 'Cut it to between 15 and 60 seconds.', 'Post it on your page with the tag the creator asks for.', 'Copy the link to the post, open the campaign and paste it.', 'Press **Send clip**.'] }],
      ['What happens next', 'The clip shows as **Waiting for review**. The bell tells you when the creator answers. While you wait, cut the next one. Your second clip is always faster.'],
      ['More help', 'The free course [Learn to clip](/learn) goes through every step slowly.']),
    d('first-campaign', 'Your first campaign', 'Megaphone', 'campaign',
      ['Have these ready', { ul: ['A link to the videos people may clip', 'Two or three moments you would love to see', 'The apps where clips may go', 'A budget from ${budget}'] }],
      ['Do this', { ol: ['Press **New campaign**.', 'Write a title that says what to clip.', 'Paste the link to your videos and write your rules.', 'Choose the apps, the pay for 1,000 views and the budget.', 'Press **Post campaign**.', 'Pay with one of the ways on the screen. The campaign opens when the money arrives.'] }],
      ['Your first week', 'Look at new clips once a day. Clippers stay with creators who answer. If no clips come in after a few days, raise the pay a little or make the rules shorter.'],
      ['Copy instead of write', 'The [templates](/templates) have ready rules for podcasts, streams, music and more.'])
  ]],
  ['For clippers', [
    d('find-a-campaign', 'Find a campaign', 'Search', 'search',
      ['Where to look', 'Open **Find campaigns** in your dashboard, or [Open campaigns](/campaigns) without an account.'],
      ['Search and sort', { t: [['Tool', 'What it does'], ['Search', 'Looks in the title, the topic, the rules and the name of the creator'], ['App', 'Shows only campaigns that take clips from that app'], ['Newest', 'Fresh campaigns, often with a full budget'], ['Best pay', 'The most money for 1,000 views first'], ['Most budget left', 'The most money still open first']] }],
      ['Read the card', { ul: ['The big number is the pay for 1,000 views.', 'The blue bar shows how much of the budget is used.', 'The small icons are the apps you may post on.'] }, { tip: 'High pay with an almost full bar can earn less than fair pay with plenty left.' }]),
    d('read-the-rules', 'Read the rules', 'ListChecks', 'list',
      ['Look for four things', { t: [['Rule', 'Why it matters'], ['Apps', 'A link from another app is turned away'], ['Fewest views to get paid', 'Below this number the clip cannot be approved'], ['Most one clip can earn', 'The clip stops earning at this amount'], ['What to do', 'Tags, topics and things to leave out']] }],
      ['Read them twice', 'Read once before you cut and once right before you post. Most clips that get a no missed a tag or used the wrong app.'],
      ['The rules changed', 'A creator can edit the text of a campaign. The pay can only go up after the first clip arrives. If you already sent a clip and a new rule makes it wrong, tell us through the [help center](/help#ask).']),
    d('post-a-clip', 'Post your clip', 'Share2', 'phone',
      ['Use your own page', 'You post the clip on your own account. It stays yours, and your page grows with it.'],
      ['Before you press post', { ul: ['The page is public.', 'The first two seconds make sense without sound.', 'The tag from the rules is in the caption.', 'The caption fits. The [Caption Counter](/tools/caption-counter) checks it.', 'No music that the app will take down.'] }],
      ['Good length per app', { t: [['App', 'Good length'], ['TikTok', '15 to 60 seconds'], ['Instagram Reels', '15 to 45 seconds'], ['YouTube Shorts', '20 to 60 seconds']] }, 'Every app has its own page with tips under [Apps](/platforms).'],
      ['After you post', 'Leave the post up until you are paid. A creator cannot check a clip that is gone.']),
    d('send-a-link', 'Send your link', 'Link2', 'link',
      ['Send it', { ol: ['Open the post on your phone or computer.', 'Press **Share** and copy the link.', 'Open the campaign in Clipy.', 'Paste the link and press **Send clip**.'] }],
      ['Links that work', { t: [['App', 'What the link looks like'], ['TikTok', 'tiktok.com/@you/video/123'], ['Instagram', 'instagram.com/reel/abc'], ['YouTube', 'youtube.com/shorts/abc'], ['X', 'x.com/you/status/123']] }],
      ['If you see an error', { t: [['Message', 'What to do'], ['The link is not from an app this campaign accepts', 'Post the clip on one of the apps shown on the campaign'], ['Link to the clip itself, not the home page', 'Open the post first, then copy the link'], ['This clip was already sent in', 'Each post can be sent once, by one person'], ['This campaign has used its whole budget', 'Pick another campaign, or wait for the creator to add money']] }]),
    d('clip-status', 'What your clip status means', 'CircleDot', 'status',
      ['The four states', { t: [['Status', 'Meaning', 'What you do'], ['Waiting for review', 'The creator has not looked yet', 'Keep the post up'], ['Approved', 'The money is in your balance', 'Ask for a payout when you like'], ['Not accepted', 'The creator said no and wrote why', 'Read the reason and fix the next one'], ['Paid', 'The money was sent', 'Nothing']] }],
      ['Nobody answers', 'After three days the clip shows up in a list for the Clipy team, and we can review it in place of the creator.'],
      ['Your clip grows later', 'The creator can raise the number of views on an approved clip, and you earn the difference. The number can never go down.'],
      ['You do not agree', 'Write to us in the [help center](/help#ask) with the link to the clip and the name of the campaign. A person looks at both sides.']),
    d('how-pay-is-worked-out', 'How your pay is worked out', 'Calculator', 'coins',
      ['The sum', 'Views divided by 1,000, times the pay. At $3 for 1,000 views, 50,000 views earn $150.'],
      ['Examples', { t: [['Views', 'Pay for 1,000', 'You earn'], ['8,000', '$2', '$16'], ['50,000', '$3', '$150'], ['120,000', '$2.50', '$300'], ['400,000', '$3, at most $500', '$500']] }],
      ['Three things can change it', { ul: ['**Fewest views to get paid.** Below it, a clip earns nothing.', '**Most one clip can earn.** Above it, the clip stops earning.', '**Budget left.** A clip can only earn what is still in the campaign.'] }],
      ['What Clipy takes', 'Nothing from you. The fee comes off what the creator pays in. Try your own numbers in the [earnings calculator](/tools/clip-earnings-calculator).']),
    d('get-paid', 'Get your money', 'Wallet', 'payout',
      ['Ask for a payout', { ol: ['Open **Settings**, **How you get paid** and write where to send the money.', 'Open **My earnings**.', 'When your balance is ${payout} or more, press **Get paid**.', 'We send your whole balance and the bell tells you when it is on its way.'] }],
      ['Good to know', { ul: ['One payout at a time. The next can start when the last one is done.', 'A payout goes to the details you had when you asked. A later change counts for the next one.', 'A person on our team sends each payout, so it is not instant.'] }, { tip: 'Never write a password, a PIN or a card number in your payment details. We will never ask for them.' }],
      ['The payout came back', 'If your details were wrong, we cancel the payout and the money returns to your balance. Fix the details and ask again.'],
      ['Taxes', 'You may have to report what you earn. The rules are different in each country, so ask a local tax adviser.'])
  ]],
  ['For creators', [
    d('write-a-campaign', 'Write a campaign', 'PenLine', 'campaign',
      ['The parts of a campaign', { t: [['Part', 'Tip'], ['Title', 'Say what to clip, such as Clip the best stories from my podcast'], ['Link to your videos', 'A channel, a playlist or a folder that is open to everyone'], ['What clippers should do', 'Three to five short lines'], ['Topic', 'Helps the right clippers find you'], ['Apps', 'Only the ones you want to be on']] }],
      ['Rules that work', { ul: ['Name moments you like.', 'Say what must be in the caption.', 'Say what to leave out.', 'Paste a link to one clip you love.'] }],
      ['Rules that push people away', { ul: ['More than ten lines', 'Asking to see a clip before it is posted', 'Exact fonts and colors', 'A promise that depends on your mood'] }, 'Need words? Take a [template](/templates).']),
    d('pay-and-budget', 'Pay and budget', 'PiggyBank', 'budget',
      ['Choose four numbers', { t: [['Number', 'What it does'], ['Pay for 1,000 views', 'What a clipper earns. You can raise it later'], ['Total budget', 'What you pay in. From ${budget}'], ['Fewest views to get paid', 'Optional. Skip clips almost nobody saw'], ['Most one clip can earn', 'Optional. Stops one big hit from using all the money']] }],
      ['What your money buys', 'Take the budget, take off the Clipy fee, divide by the pay and multiply by 1,000. The [budget calculator](/tools/campaign-budget-calculator) does it for you.'],
      ['The fee', '{fee}. You see it before you pay. If it changes later, a payment you already started keeps the old one.'],
      ['It cannot go over', 'When the budget is used up, the campaign takes no more clips. You are never charged more than you paid in.']),
    d('pay-for-a-campaign', 'Pay for a campaign', 'CreditCard', 'card',
      ['Ways to pay', 'The campaign page shows every way that is open right now. That can be a card, PayPal, Razorpay, a bank transfer or another way.'],
      ['Pay online', { ol: ['Press the button for card, PayPal or Razorpay.', 'Pay on the page of the payment company. We never see your card number.', 'You come back to Clipy and the campaign opens by itself.'] }],
      ['Pay another way', { ol: ['Copy the payment details and the short code.', 'Send the money and write the code in the message.', 'We match the code and open your campaign.'] }, { tip: 'No code on the payment? Write to us with the amount and the date, and we will find it.' }],
      ['Change your mind', 'Before you pay, open the campaign and change the amount or cancel the payment. Nothing is charged.']),
    d('review-clips', 'Review clips', 'BadgeCheck', 'review',
      ['Say yes', { ol: ['Open your campaign and press **Watch clip**.', 'Look at the post and read the number of views.', 'Press **Approve** and type the number.', 'Check the amount and confirm.'] }],
      ['Say no', 'Press **Say no** and write a reason. The clipper reads it, so write it the way you would want to hear it. A good reason is short and tells them what to change.'],
      ['Fair reasons to say no', { ul: ['A rule on the campaign page was missed.', 'The clip changes what someone meant.', 'The post is private or was deleted.', 'The views look bought.'] }],
      ['Unfair reasons', { ul: ['You added a rule after the clip was posted.', 'You do not like that it did well.', 'You wanted to save the budget.'] }, 'If this keeps happening, we review the clips ourselves.'],
      ['You cannot undo a yes', 'Once a clip is approved, the money belongs to the clipper.']),
    d('count-views', 'Count the views', 'Eye', 'views',
      ['Where to look', { t: [['App', 'Where the views are'], ['TikTok', 'On the video in the profile of the clipper'], ['Instagram', 'Under the reel, or on the reel in the profile'], ['YouTube', 'Under the Short, in the description'], ['X', 'Under the post'], ['Facebook', 'Under the video']] }, 'Some apps hide views from other people. Ask the clipper for a screenshot in that case.'],
      ['When to count', 'Most clips get their views in the first few days. Approve early so the clipper is happy, and raise the number later.'],
      ['Update the number', 'Open the clip and press **Update views**. The number can only go up, and only until the clipper has been paid.']),
    d('pause-or-end', 'Pause or end a campaign', 'CirclePause', 'pause',
      ['Pause', 'Nobody can send new clips while a campaign is paused. Clips that already came in still wait for your answer. Press **Open again** at any time.'],
      ['End', { ol: ['Open the campaign and press **End**.', 'Answer every clip that is still waiting.', 'We send back the part of the budget nobody earned.'] }],
      ['Which one to use', { t: [['You want to', 'Use'], ['Catch up with reviews', 'Pause'], ['Take a holiday', 'Pause'], ['Get the rest of your budget back', 'End'], ['Start over with new rules', 'End, then post a new one']] }]),
    d('money-back', 'Get unused budget back', 'Undo2', 'refund',
      ['What comes back', 'Everything in the budget that no clipper earned. The Clipy fee stays, because it was taken when you paid in.'],
      ['An example', { t: [['', ''], ['You paid in', '$500'], ['Clipy fee at 10%', '$50'], ['Clippers earned', '$320'], ['Comes back to you', '$130']] }],
      ['How it works', { ol: ['End the campaign.', 'Say yes or no to every clip that is waiting.', 'Your campaign moves to our list of budgets to send back.', 'We send the money the way you paid, and you get a message.'] }],
      ['Clippers come first', 'Money a clipper already earned never goes back to a creator.'])
  ]],
  ['Clip editor', [
    d('upload-a-video', 'Upload a video', 'Upload', 'upload',
      ['Upload', { ol: ['Open **Clip editor**, then **Videos**.', 'Drop a file on the page or press **Select file**.', 'Wait for the bar to finish. Keep the page open.'] }, 'No video at hand? Press **Try a sample**.'],
      ['Limits', { t: [['', ''], ['File types', 'MP4, MOV, WebM, MKV, AVI and most others'], ['One file', 'Up to 2 GB'], ['Your account', 'Up to 20 GB in total']] }],
      ['Out of space', 'Delete long videos you have finished with. Clips you made from them are deleted too, so download those first.'],
      ['Only upload videos you may use', 'That means your own, or videos from a campaign you joined. Read [Who owns a clip](/trust/who-owns-a-clip).']),
    d('cut-a-clip', 'Cut a clip', 'Scissors', 'clip',
      ['The quick way', { ol: ['Choose a video at the top of the editor.', 'Play it and stop where the clip should start. Press **I**.', 'Play on to the end of the moment. Press **O**.', 'Pick a shape and press **Make clip**.'] }],
      ['Fine tuning', 'Drag the two handles under the video, or type the exact second for the start and the end. The arrow keys move one second at a time.'],
      ['Many clips from one video', 'You do not have to wait. Mark the next part while the first clip is being made. All of them show up under **Clips**.'],
      ['It failed', 'Open **History** in the clip editor. It shows the reason. Pressing **Make clip** once more often fixes it.']),
    d('shapes-and-quality', 'Shapes, quality and file types', 'Crop', 'shapes',
      ['Pick a shape', { t: [['Shape', 'Good for'], ['Tall', 'TikTok, Reels, Shorts'], ['Square', 'Feeds on Instagram, Facebook and LinkedIn'], ['Portrait', 'Instagram posts'], ['Wide', 'YouTube and X'], ['Same as the video', 'When you will edit it somewhere else']] }],
      ['Pick a quality', { t: [['Quality', 'Use it for'], ['High', 'The clip you will post'], ['Medium', 'A smaller file'], ['Fast draft', 'A quick look before the real one']] }],
      ['Pick a file type', { ul: ['**MP4** works everywhere. Use it if you are not sure.', '**WebM** is smaller and made for websites.', '**GIF** has no sound and repeats by itself.'] }, { tip: 'Always the same choice? Save it in Settings, Profile, under New clips start with.' }]),
    d('speed-sound-and-fades', 'Speed, sound and fades', 'Gauge', 'sound',
      ['Speed', 'From 0.5x to 2x. A slow story often feels better at 1.25x, and most people will not notice.'],
      ['Sound', 'Mute the clip when the app will add its own music, or when the sound belongs to someone else.'],
      ['Fades', 'A fade makes the clip start or end softly. Half a second is enough. Leave it at 0 when the first word matters, because a fade hides it.'],
      ['Notes', 'Write a note on a clip to remember which campaign it is for. Only you can see it.']),
    d('download-clips', 'Download your clips', 'Download', 'download',
      ['One clip', 'Open **Clips** in the clip editor and press the download button on the clip.'],
      ['Many clips', { ol: ['Tick the clips you want.', 'Press **Download ZIP**.', 'Open the ZIP file on your computer.'] }],
      ['On a phone', 'The clip lands in your downloads. Save it to your photos first if the app cannot find it.'],
      ['Folders', 'Keep the videos of each creator in their own folder. Make one under **Folders** and pick it at the top right of the editor.']),
    d('keyboard-shortcuts', 'Keyboard shortcuts', 'Keyboard', 'keyboard',
      ['In the clip editor', { t: [['Key', 'What it does'], ['Space', 'Play or pause'], ['I', 'Start the clip here'], ['O', 'End the clip here'], ['Left arrow', 'Back one second'], ['Right arrow', 'Forward one second']] }],
      ['Everywhere in the dashboard', { t: [['Key', 'What it does'], ['Ctrl K, or Cmd K on a Mac', 'Search for any page'], ['Esc', 'Close a menu or a window']] }],
      ['A fast way to work', 'Rest one hand on I and O and the other on the arrows. Watch the video once and make a clip each time you smile.'])
  ]],
  ['Your account', [
    d('change-your-login', 'Change your email or password', 'KeyRound', 'key',
      ['Change your email', { ol: ['Open **Settings**, **Email and password**.', 'Type the new email and your password.', 'Open the link we send to the new address.'] }],
      ['Change your password', { ol: ['Open the same page.', 'Type your current password, then the new one.', 'All your other devices are logged out.'] }],
      ['Forgot your password', 'Press **Forgot password?** on the [log in](/login) page. We email you a link that works once and for one hour.'],
      ['Too many tries', 'After ten wrong passwords we stop for 15 minutes. It keeps other people from guessing.']),
    d('two-step-login', 'Turn on two step login', 'ShieldCheck', 'shield',
      ['What it is', 'After your password we also ask for a code from your phone. A stolen password is then not enough to get in.'],
      ['Turn it on', { ol: ['Put a free app such as Google Authenticator on your phone.', 'Open **Settings**, **Login safety** and press **Turn on**.', 'Scan the square with the app.', 'Type the 6 digits the app shows.', 'Save the 8 backup codes in a safe place.'] }],
      ['You lost your phone', 'Log in with one of the backup codes. Each code works once. No codes left? Write to us in the [help center](/help#ask).'],
      ['You do not have to', 'It is your choice. We recommend it if you keep a balance or run big campaigns.']),
    d('emails-and-messages', 'Emails and messages', 'Bell', 'bell',
      ['The bell', { t: [['You are a', 'The bell tells you when'], ['Clipper', 'A clip is approved or gets a no, a clip earns more, a payout is sent'], ['Creator', 'Your campaign opens, a clip arrives, money comes back']] }],
      ['Emails', 'We send the same news by email. Turn that off in **Settings**, **Profile**. Emails about your password and your login always arrive.'],
      ['Is this email really from Clipy?', { ul: ['We never ask for your password.', 'We never ask you to pay to get a payout.', 'If you are not sure, do not press the link. Open Clipy yourself and look at the bell.'] }]),
    d('devices', 'See where you are logged in', 'MonitorSmartphone', 'devices',
      ['Look at the list', 'Open **Settings**, **Login safety**. You see each browser that is logged in and when it was last used.'],
      ['Log out the others', 'Press **Log out the others**. Only the device in your hand stays logged in.'],
      ['Something looks strange', { ol: ['Log out the other devices.', 'Change your password.', 'Turn on [two step login](/docs/two-step-login).', 'Check your payment details in Settings.'] }],
      ['How long a login lasts', 'You stay logged in for up to 30 days. On a shared computer, log out when you are done.'])
  ]],
  ['For developers', [
    d('api-basics', 'API basics', 'Code2', 'code',
      ['Log in', 'Every request goes to your Clipy address, followed by /api. Log in once to get a token.', { code: 'curl -X POST https://your-clipy-site/api/auth/login \\\n  -H "Content-Type: application/json" \\\n  -d \'{ "email": "you@example.com", "password": "your password" }\'' }, 'If two step login is on, the answer asks for a code before it gives you a token.'],
      ['Use the token', 'Send it with every request that is about you.', { code: 'curl https://your-clipy-site/api/my/submissions \\\n  -H "Authorization: Bearer $CLIPY_TOKEN"' }, { tip: 'A token is as strong as your password. Keep it out of your code and out of screenshots.' }],
      ['Errors', { t: [['Code', 'Meaning'], ['400', 'Something in the request is wrong. The error text says what'], ['401', 'Log in again'], ['403', 'You may not do this, or your email is not confirmed'], ['404', 'It does not exist, or it is not yours'], ['409', 'This clip was already sent in'], ['429', 'Too many requests. Wait a little']] }],
      ['Limits', 'Up to 900 requests a minute from one address. Logging in, signing up and support messages have lower limits.']),
    d('api-campaigns', 'API: campaigns and clips', 'Braces', 'api',
      ['Campaigns', { t: [['Request', 'What it does'], ['GET /api/campaigns', 'Open campaigns. No login needed'], ['GET /api/campaigns/:id', 'One campaign with its rules'], ['GET /api/my/campaigns', 'Campaigns you posted'], ['POST /api/campaigns', 'Post a campaign'], ['PATCH /api/campaigns/:id', 'Change, pause or end it']] }],
      ['Links to clips', { t: [['Request', 'What it does'], ['POST /api/campaigns/:id/submissions', 'Send the link to a clip'], ['PATCH /api/submissions/:id', 'Approve with views, or say no with a reason'], ['GET /api/my/submissions', 'Your clips, balance and payouts'], ['POST /api/my/payouts', 'Ask for your whole balance']] }],
      ['Post a campaign', { code: 'curl -X POST https://your-clipy-site/api/campaigns \\\n  -H "Authorization: Bearer $CLIPY_TOKEN" \\\n  -H "Content-Type: application/json" \\\n  -d \'{\n    "title": "Clip my podcast stories",\n    "sourceUrl": "https://www.youtube.com/@you",\n    "brief": "Pick one story. Tag the show.",\n    "category": "Podcast",\n    "platforms": ["tiktok", "youtube"],\n    "rate": 3,\n    "budget": 300\n  }\'' }, 'Money is always in dollars.']),
    d('api-editor', 'API: videos and the clip editor', 'Film', 'upload',
      ['Videos', { t: [['Request', 'What it does'], ['POST /api/sources/upload', 'Upload a file in the field called video'], ['GET /api/sources', 'Your videos'], ['DELETE /api/sources/:id', 'Delete a video and its clips']] }],
      ['Clips', { t: [['Request', 'What it does'], ['POST /api/clips', 'Cut a clip'], ['GET /api/clips/:id', 'See how far it is'], ['GET /api/clips/:id/download', 'Get the file']] }],
      ['Cut a clip', { code: 'curl -X POST https://your-clipy-site/api/clips \\\n  -H "Authorization: Bearer $CLIPY_TOKEN" \\\n  -H "Content-Type: application/json" \\\n  -d \'{\n    "sourceId": "src_123",\n    "startTime": 41,\n    "endTime": 72,\n    "aspectRatio": "9:16",\n    "outputFormat": "mp4",\n    "renderNow": true\n  }\'' }],
      ['What you can send', { t: [['Field', 'Values'], ['aspectRatio', 'original, 9:16, 1:1, 4:5 or 16:9'], ['outputFormat', 'mp4, webm or gif'], ['quality', 'draft, medium or high'], ['speed', '0.25 to 4'], ['fadeIn, fadeOut', '0 to 10 seconds'], ['muteAudio', 'true or false']] }]),
    d('use-clipy-from-ai', 'Use Clipy from an AI app', 'Bot', 'robot',
      ['What it can do', { t: [['Tool', 'What it does'], ['find_campaigns', 'Lists open campaigns'], ['submit_clip', 'Sends the link to a clip'], ['my_earnings', 'Shows clips, status and money'], ['list_sources', 'Lists your videos'], ['create_clip', 'Cuts a clip'], ['list_clips', 'Lists clips you made'], ['get_clip', 'Shows how far a clip is']] }],
      ['Set it up', { ol: ['You need the Clipy project on your computer and Node.js.', 'Get a token as shown in [API basics](/docs/api-basics).', 'Add the settings from the [Claude page](/integrations/claude) or the [page for other AI apps](/integrations/mcp).', 'Restart the app and ask for open campaigns.'] }],
      ['What it cannot do', 'It cannot approve clips, change your password or send money.'])
  ]]
];

export const DOCS = DOC_GROUPS.flatMap(([group, list]) => list.map((x) => ({ ...x, group })));

/* The free course at /learn. Each lesson ends with something to do. */
const l = (slug, title, art, mins, goal, sections, task) => ({ slug, title, art, mins, goal, sections, task });
export const LESSONS = [
  l('what-makes-a-clip', 'What makes a good clip', 'star', 4, 'See the difference between a part of a video and a clip.', [
    ['One idea', 'A clip says one thing. If you need the word "and" to describe it, you have two clips.'],
    ['It stands alone', 'A stranger who never saw the full video must understand it. No "as I said before", no names without a face.'],
    ['It makes you feel something', { t: [['Feeling', 'Example'], ['Surprise', 'A number nobody expected'], ['Laughter', 'A joke that lands fast'], ['Hope', 'Someone who made it after a hard start'], ['Anger', 'An unfair story'], ['Use', 'A tip you can try today']] }]
  ], 'Open an app you like and save three clips from one topic. Write one word for each: what did it make you feel?'),
  l('watch-like-a-clipper', 'Watch like a clipper', 'search', 5, 'Find ten moments in one hour of video.', [
    ['Do not cut yet', 'Watch first, cut later. People who stop to cut each moment lose the thread and get tired.'],
    ['Write down times', 'Keep a list with the time and three words, such as 14:20 lost the job. The [Clip Planner](/tools/clip-planner) can give you a list to fill in.'],
    ['Listen for turns', { ul: ['But then', 'Nobody knows this', 'I was wrong about', 'The craziest part is', 'Can I be honest'] }, 'The seconds after these words are often the clip.'],
    ['Use speed', 'Watch at 1.5x. Slow down when something happens.']
  ], 'Take one long video and write down ten times. Put a star next to the best three.'),
  l('the-first-two-seconds', 'The first two seconds', 'bolt', 4, 'Start a clip so people stay.', [
    ['Start in the middle', 'Skip hello. Skip the question if the answer is strong enough. Start on the first word that matters.'],
    ['Three good openings', { ul: ['**A claim:** Most people brush their teeth wrong.', '**A question:** What would you do with one year left?', '**A picture:** something moving or strange on screen.'] }],
    ['The mute test', 'Play it without sound. If the first two seconds are a face that waits to speak, cut later.']
  ], 'Cut one of your three moments in three ways, each with another first second. Ask a friend which one they would keep watching.'),
  l('cut-out-the-slow-parts', 'Cut out the slow parts', 'clip', 4, 'Make a clip feel fast without rushing it.', [
    ['Remove air', 'Take out long breaths, "you know" and words said twice. Keep a pause if it builds the moment.'],
    ['Keep the meaning', 'Never cut a sentence so it says something else. It is unfair, and the creator will say no.'],
    ['End early', 'Stop right after the strongest word. Do not wait for the laugh to finish. An early end makes people watch again.']
  ], 'Take your best clip and make it five seconds shorter.'),
  l('make-it-tall', 'Make it fit a phone', 'phone', 3, 'Turn a wide video into a tall one that still works.', [
    ['Who is talking?', 'In a tall clip there is room for one face. Pick the part where the person who speaks is near the middle.'],
    ['Leave room', 'Apps put buttons on the right and words at the bottom. Keep faces and text in the middle.'],
    ['Two people?', 'Try a square clip. Both faces fit, and it still looks good on a phone.']
  ], 'Make the same clip tall and square. Look at both on your phone, not on your computer.'),
  l('add-captions', 'Add captions people can read', 'captions', 4, 'Keep people who watch without sound.', [
    ['Big and short', { ul: ['One or two lines', 'Four to seven words at a time', 'White letters with a dark edge'] }],
    ['On time', 'Show the words when they are said. Early captions spoil the joke.'],
    ['Check three things', 'Names, numbers and swear words. Machines get all three wrong.'],
    ['Where to make them', 'TikTok, Instagram and YouTube can add captions for free while you post.']
  ], 'Add captions to one clip and read them out loud once. Fix every mistake.'),
  l('write-the-caption', 'Write the words under the clip', 'pen', 3, 'Help people and apps understand your clip.', [
    ['Line one does the work', 'Most apps hide the rest. Put the topic and the name of the person in the first line.'],
    ['Ask for one thing', 'A question people can answer in one word gets more comments than a long text.'],
    ['Tags', 'Three to five that fit. The [Hashtag Maker](/tools/hashtag-formatter) writes them for you.'],
    ['Do not forget the rules', 'If the campaign asks for a tag or a mention, this is where it goes.']
  ], 'Write three captions for one clip. Use the shortest.'),
  l('post-and-learn', 'Post, wait and learn', 'chart', 4, 'Know what to do with the numbers.', [
    ['Give it time', 'A clip can sleep for two days and then move. Do not delete it after an hour.'],
    ['Read the numbers', { t: [['You see', 'It often means'], ['Few views', 'The start did not hold people'], ['Many views, few likes', 'It was fine but not special'], ['Many saves', 'It was useful. Make more like it'], ['Many comments', 'It touched something. Clip the next part']] }],
    ['Change one thing', 'If you change the length, the topic and the captions at once, you learn nothing.']
  ], 'After three days, write down what your best clip did differently. Do that again.'),
  l('send-clips-that-get-a-yes', 'Send clips that get a yes', 'review', 3, 'Pass the review the first time.', [
    ['Check before you send', { ul: ['The post is public', 'The app is on the list', 'The tag is there', 'The meaning is the same as in the full video', 'The link opens the clip'] }],
    ['After a no', 'Read the reason, fix it in the next clip and send that one. Creators remember people who listen.'],
    ['Stay with good creators', 'When someone pays fair and answers fast, stay. You know their videos, so each clip takes less time.']
  ], 'Send one clip to a campaign. If you have none, find one in [Open campaigns](/campaigns).'),
  l('make-it-a-habit', 'Make it a habit', 'calendar', 4, 'Build a week you can keep.', [
    ['Do one job at a time', 'Watch on one day, cut on the next, post on the days after. Switching is what makes it slow.'],
    ['A small plan', { t: [['Day', 'Do'], ['Monday', 'Pick a campaign and watch'], ['Tuesday', 'Cut five clips'], ['Wednesday to Friday', 'Post one or two a day'], ['Saturday', 'Send all links'], ['Sunday', 'Look at the numbers']] }],
    ['Be honest about money', 'Some weeks pay well and some do not. Do not spend money before a clip is approved.']
  ], 'Write your own week on paper and put the first task in your calendar.')
];
