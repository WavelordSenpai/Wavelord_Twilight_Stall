# WAVELORD: THE MIDNIGHT MARKET
## A Free, In-Browser AI Film Studio - No Login, No Money, No Server

**Creator:** Viresh Singh / Wavelord
**Brand:** WAVELORD TECH
**Status:** WORKING on Android Chrome, with 1 tiny UI bug (top cut-off) - Fix implemented (untested on device)
**Footer:** Built with appreciation, respect, and a desire to create with what's available now. - Viresh Singh / Wavelord

---

## WHAT IS THIS?

Not a picture. Not a video. A working film studio that lives in your browser.
You press START. It makes a whole mini film for you. With you inside it.

Story: In a town, there is a market that only appears at midnight.
One stall is empty. The old owner left you a recipe, a song, and a voice note.
"If you can bring this stall back to life, the whole market comes back to life."
You are the Director. You are the Chef. You are the Storyteller.
You build the stall, you solve the recipe, you pick the voice, you pick the music, you pick the ending - and the market opens.
NO SPACE. NO NASA. NO ALIENS. Real life + fantasy only. Market, food, people, lanterns, music.

---

## WHAT IT DOES - 7 STAGES

### Stage 0 - Cover
Title: WAVELORD: THE MIDNIGHT MARKET
Subtitle: A market that only appears at midnight. One empty stall. One recipe. You bring it back to life.
Button: START - OPEN THE MARKET
Note: Free. No login. All on your device.

### Stage 1 - Lanterns - Wan 2.2 + Three.js + AudioCraft idea
Screen dark. Market street lanterns light up one by one left to right.
Music starts: Web Audio API, warm street music, Cinematic + Happy.
Text: "Midnight. The market is waking up..."
Auto-advance after 6 seconds. Skip button. Floating Lantern Wish input.

### Stage 2 - Voice Note - Fish Speech + Chatterbox idea
Old owner's letter: "My stall is yours now. The recipe is inside. If you bring it back to life, the whole market comes back."
Voice Mood: Mysterious / Warm / Dramatic
Uses speechSynthesis to read letter. Sliders: Speed, Pitch. Device voices loaded after voiceschanged. Play, Pause, and Stop (stops both voice and music).

### Stage 3 - Build The Stall - Blender MCP + Three.js idea
Lazy-loaded 3D stall in browser with Three.js (with 2D Canvas fallback if WebGL/CDN fails): stall box + roof + sign + lanterns + bowls.
Pickers: Roof Colour - Red / Teal / Gold, Sign Text - input, Lanterns - ON/OFF, Lighting - Midnight / Dawn
Drag to look around with touch. Live preview updates.

### Stage 4 - Recipe Puzzle - Manim idea
Text: "The secret is in the circle. Grow it to the right size."
Circle on Canvas, equation: A = pi x r squared
Button: Grow Circle - starts at r = 1.0, grows +0.8 per tap, max 5 taps. At r = 3.6, A = 40.7, unlocks and disables button ("Unlocked ✓").
Secret: "Secret: A pinch of kindness + a song while you cook."
Text: "Math became cooking. You solved it."
Menu Builder (Stage 4b): Pick 3 dishes from Roti, Bake, Soup, Sweet Bread, Juice.

### Stage 5 - Your Name - WhisperX idea
Text: "What is your stall called?"
Input: Stall Name, Button: Speak It - uses SpeechRecognition if available (5 alternatives + Wavelord phonetic handling).
If not supported: "Your browser does not support live listening. Type it instead."
Live Subtitles Preview (.srt):
1
00:00:00,000 --> 00:00:03,500
Welcome to Golden Bowl.
2
00:00:03,500 --> 00:00:07,000
The midnight lanterns are lit for you.
Stall name appears on 3D sign + as SRT subtitles with Copy SRT button.

### Stage 6 - Choose Ending - Director Choice
Two cards (tap or hover plays 3-second music preview):
A) OPEN THE STALL - "You cook. People come. Music plays. The market lives." - Joyful bustling market melody
B) GIVE THE RECIPE AWAY - "You share it. Everyone cooks. The market lives in every home." - Warm, tender cinematic arpeggio
User picks one. Music + voice tone changes.

### Stage 7 - Director Board + Auto Edit + Export - ComfyUI + MoviePy + FFmpeg + LosslessCut idea
Director Board: [ Scene ] -> [ Voice ] -> [ Recipe ] -> [ Music ] -> [ Ending ] - Up / Down to reorder.
Auto Edit: Button "Auto Edit My Film" - Cutting... Adding Titles... Mixing Music... Adding Subtitles...
Trim: Start / End sliders - "Cut the boring part. Keep the best part."
Preview: Canvas 16:9, stall + lanterns + title + subtitles + voice + music together.
Record: Button "Record 15s Film" - MediaRecorder, download midnight-market-film.webm
Export: midnight-market-script.txt, midnight-market-subtitles.srt, midnight-market-music.wav, midnight-market-film.webm
Extra: Make My Poster (1080x1920 PNG) + Copy Share Text
Clear All: "Start a new night? This clears your stall, recipe, and film." Yes / Cancel.

---

## INSPIRATION + CREDIT - HONEST SOURCES

Inspired by 12 open-source tools from @syntaix.ai Instagram carousel - "I'M TURNING Muse INTO AN AI FILM DIRECTOR - 13 OPEN-SOURCE TOOLS"
1. Wan 2.2 - 2/15 - AI Video Generation - Wan-Video / Wan2.2 - https://wan.video - 20442 stars - Turn text/image into realistic AI video scene.
2. Manim - 4/15 - Code-Based Animations - ManimCommunity / manim - https://www.manim.community - 44614 stars - Turn math into clear animated videos.
3. Three.js - 6/15 - 3D Web Experiences - mrdoob / three.js - https://threejs.org/ - 121883 stars - 3D directly inside websites.
4. ComfyUI - 7/15 - Visual AI Workflows - Connect AI tools with blocks.
5. Blender MCP - 5/15 - AI-Powered 3D Creation - AI controls Blender 3D with normal words.
6. FFmpeg - 8/15 - Video Processing Powerhouse - Combine clips, add subtitles, convert formats.
7. MoviePy - 9/15 - Automated Video Editing - Edit video with Python code.
8. LosslessCut - 10/15 - Lossless Video Editing - Cut video, keep original quality.
9. WhisperX - 11/15 - AI Transcription - Speech to text, timed subtitles, speaker detection.
10. Fish Speech - 12/15 - Natural AI Voice - Text to natural voice.
11. Chatterbox - 13/15 - Expressive AI Voice - Text to expressive voice.
12. AudioCraft - 14/15 - AI Music & Sound - facebookresearch - MusicGen, text to music.
Slide 3/15 is UNKNOWN - we say "12 of 13 confirmed" - we do NOT guess it.
Slide 1/15 + 15/15 are intro / outro, not tools.
Note: This project is INSPIRED, not a copy. Real tools need PC / Python / GPU. This studio is a FREE IN-BROWSER version of the IDEA, for fun, for learning, for people with just a phone.

---

## TECH - HOW IT WORKS, FREE ONLY

- 100% FREE. No login. No signup. No API key. No card. No server.
- Everything runs IN BROWSER on user's device.
- speechSynthesis for Voice (Fish Speech / Chatterbox idea)
- SpeechRecognition / webkitSpeechRecognition for Transcription (WhisperX idea)
- Web Audio API for Music Maker (AudioCraft / MusicGen idea)
- Canvas + MediaRecorder for Video (FFmpeg / MoviePy / LosslessCut idea)
- Three.js (lazy-loaded at Stage 3 with 2D Canvas fallback) for 3D (Blender MCP / Three.js idea)
- localStorage only for Save My Night. No server, no tracking.
- No iframes. No srcdoc. Mobile-first, Android Chrome.
- UI top:60px with padding-top:90px on stages, bottom nav safe-area padding-bottom:90px + env(safe-area-inset-bottom).

---

## REUSABLE PARTS - FOR FUTURE PROJECTS

1. Director Board component (`src/components/DirectorBoard.tsx`) - reuse for future stories
2. Export functions (`src/lib/exports.ts`) - exportScript(), exportSubtitles(), exportMusic(), exportVideo()
3. Music Maker (`src/lib/audioEngine.ts`) - makeMusic(mood) for Cinematic / Happy / Scary / Warm / Tender
4. 3D Stall (`src/lib/makeStall.ts`) - makeStall(roofColour, signText, lanternsOn)
5. Story object (`src/story.ts`) - STORY = { title, subtitle, coverText, voiceNote, recipeSecret, endingA, endingB }
