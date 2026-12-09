
to add to your README:
# vexil · Team 24 · Zero to Hero

vexil is a place to create and share code (websites, games and tools), made so anyone can code quickly and easily, even if they can't code yet.

## What we solve
vexil makes coding quick and easy for everybody. For example:
- You want to make a project fast but can't code or don't have time. Use Bob to generate code for you in seconds, with live updates.
- You want basic code to start your own project from. Use the search bar to find whatever you need.
- You can't find a place to share code without hassle. On vexil, press Share code, paste or type your project's code, then publish.

## How we built it
- **Tools:** I designed vexil in Canva, built it in Lovable, and hosted it on Vercel.
- **What we gave the AI:** a code-sharing PRD, editor sketches, and build prompts.
- **What the AI got wrong:** I asked the AI to add my logo to the site. It added the logo as something new, when I wanted it to replace the Lovable "L" with my logo.

## How it works inside
What people see → the rules → the data
- **What people see:** log in
- **The rules:** saves your account info
- **The data:** keeps it in a database for future logins
- **Where it lives:** online, deployed on Lovable and Vercel (vexilshare.lovable.app)
- **AI inside:** Bob runs on a Gemini API key from Google AI Studio

## What we learned and next steps
- **Who tried it:** my friends Kubi, Ocean and Katya, and my dad. Most of them said the AI was slow (fixed) and the design was too plain.
- **What works:** the website is mostly smooth and fits together well.
- **What's still broken:** Google sign-in doesn't work on Vercel.
- **What's next:** add themes and more customization.

## Try it
Live link: http://vexilshare.lovable.app