# Things a site like this needs

The small things that are easy to forget, in plain words. The first part is done. The second part is still open, with the most important first.

## Done

**Email.** The site sends email through any mail company that gives you SMTP details. It confirms addresses, resets passwords, warns about account changes and tells people about their clips and money. People can turn the last kind off.

**Support mail.** The help page has a form. Messages arrive in the admin panel under Support and in your support inbox. You can answer from both.

**Forgot password.** People get a link that works once and for one hour. The page never says whether an email has an account. A new password logs out every device.

**Login safety.** Passwords and login tokens are never saved in a readable form, so a stolen copy of the database does not let anyone log in. People see where they are logged in and can log out the other places. Changing the email needs the password.

**Two step login.** Anyone can turn it on in Settings, and nobody has to. Logging in then needs a code from a phone app as well. Eight backup codes help when the phone is lost. Admins control the money, so they should turn it on.

**Limits.** Too many requests, wrong passwords, sign ups or support messages from one place are stopped for a while. One account can only store 20 GB.

**Attacks from other websites.** Other websites cannot act with the login of your visitors, load their code into your pages or show your site inside theirs.

**Personal details.** Clips made in the editor lose the hidden place and camera details of the video. Error messages do not show how the server works. Creators do not see the email or payment details of clippers.

**Database.** Clipy can use its own file or an online Postgres such as Neon or Supabase. A copy is made every day and the last 7 stay on the server.

**Site details.** The admin can change the name, logo, browser icon, tab title, search text, picture for shared links, social links, terms and privacy.

## Before you take real money

**Terms and privacy text.** The pages are there, but empty. Ask a lawyer who knows your country, because you hold money for other people. Write the text in **Settings**, **Terms and privacy**.

**Tax and identity rules.** Many countries want you to know who you pay and to report it. The site does not collect tax forms or check IDs.

**Your own keys.** Add the mail details and the Stripe, PayPal or Razorpay keys to the `.env` file. Make one small real payment and one refund before you open the site.

**HTTPS and a firewall.** Use HTTPS and set `COOKIE_SECURE=true`. Only ports 80, 443 and your own SSH should be open.

**Protection from big attacks.** The limits stop one person, not thousands of computers at once. Put Cloudflare or a similar service in front of the server for that.

**Backups in another place.** The daily copy is on the same server and has no videos in it. Copy the whole data folder to another place each day, and try once to restore it.

## Should be added next

**Delete my account and download my data.** Many privacy laws ask for both. Today an admin has to do it by hand.

**Checked view counts.** Creators type the views in. Reading them from TikTok, YouTube and Instagram needs approval from each of them.

**Automatic payouts and refunds.** Today the admin sends them and marks them as sent.

**Disputes.** A clipper who disagrees with a review can only write to support. A screen with both sides would be better.

**Fake views.** Nothing checks for bought views. At least look at any clip that grows very fast before you pay.

**Alerts when the site is down.** Let a free uptime service open `/api/health` every minute and email you.

**A check against robots.** The form limits stop simple ones. Add a captcha if fake accounts show up.
