# QDeck

QDeck is a voice-guided presentation studio for PDF slide decks. Say “Let’s move on to hashing,” and QDeck uses Gemini to match the transition to a slide. During Q&A, a question can bring an earlier diagram back on screen. The presenter can take over with the arrow keys at any time.

## Try it with a deck

1. **Prepare.** Upload a PDF and select a slide in the outline. Add a speaking cue in your own words. If several slides have the same title, give each a distinct cue such as “split the full leaf” or “link the new leaf to its neighbor.”
2. **Find further reading.** Selecting a slide in the outline lets WebRouter look up material about its topic. Up to three links appear below the speaking cue. For a slide with little extractable text, save a cue with a specific topic.
3. **Present.** Click **Present**, turn on **External navigation**, and click **Start listening**. Allow microphone access. Try “Next slide” first, then a transition that matches one of your cues. Open **Live transcript** to see what the browser heard.
4. **Take a question.** Switch to **Q&A mode**. In a database lecture, try “Can you show how a hash function maps a key to a bucket?” Gemini uses the deck as context to propose a slide or hold the current one.
5. **Share the sources.** On the outline, check how many slides have reading links, then click **Publish reading PDF & create QR**. On the final slide, click **Show QR** beside the navigation controls. Audience members can scan it and open the PDF’s clickable links. **Hide QR** returns the space to the slide.

To practice, choose **Rehearse**, deliver the talk, then choose **End rehearsal** to see time spent on each slide.

## Run locally

Use Node.js 22 or newer, npm, and a microphone-capable browser. The following commands assume macOS or Linux and a terminal open in the project root, beside `package.json`.

1. Install the JavaScript dependencies.

   ```sh
   npm ci
   ```

2. For further reading, install the WebRouter CLI in the location QDeck checks by default.

   ```sh
   python3 -m venv "$HOME/.venvs/cueline-webrouter"
   "$HOME/.venvs/cueline-webrouter/bin/python" -m pip install webrouter==0.16.0
   ```

3. Create `.env.local` in the project root and add your Gemini API key. Keep this file private and out of Git. If your WebRouter search provider needs credentials, configure those for the CLI as well.

   ```dotenv
   GEMINI_API_KEY=your_key_here
   ```

   Optional settings include `GEMINI_MODEL` for the model used by the server and `WEBROUTER_BIN` for the absolute path to a different WebRouter executable.

4. Run `npm run dev` and open the local URL printed by Vite. Restart Vite after editing server settings. To check a production build locally, run `npm run build` followed by `npm run preview`. The Gemini, search, and publishing routes need the server middleware to run.

## How it works

| Part | Responsibility |
| --- | --- |
| PDF.js and IndexedDB | Render PDF pages, extract slide text, and keep decks and cues in the current browser profile. |
| Browser speech recognition | Produce the live transcript. Use localhost or HTTPS and allow microphone access. |
| Gemini | Use slide context, speaking cues, recent speech, and the rules in `server/slide-rules.md` to select a slide. The presentation session checks the decision before applying it. |
| WebRouter | Search for further reading while the presenter prepares the outline. |
| PDFKit and QRCode | Build a reading handout organized by slide and encode its URL in a QR code. |

## Audience access

For the local demo, the presenter’s computer serves the published PDF on port `4174`. Connect audience phones to the same Wi-Fi, keep QDeck running, and test one scan before presenting. Guest Wi-Fi that isolates devices can prevent phones from reaching the PDF. Published handouts are held in memory, so publish again after a server restart. Use **Export reading PDF** for a copy you can distribute afterward.

## Controls

| Key | Action |
| --- | --- |
| Right arrow, Page Down, or Space | Next slide |
| Left arrow or Page Up | Previous slide |
| M | Start or stop listening |
| Q | Toggle Q&A mode |
| A | Pause or resume external navigation |
| F | Toggle fullscreen |

## Troubleshooting the live demo

- **No transcript appears.** Check microphone permission and whether the browser supports speech recognition. Try Chrome on localhost.
- **Words appear but the slide stays put.** Confirm external navigation is on. From the first slide of a multi-slide deck, say “Next slide” and pause. In browser developer tools, filter the Network tab by `gemini`. The `outline` request prepares deck context and `decide` handles a navigation decision. A successful decision with `targetIndex: null` means hold.
- **Gemini reports HTTP 429.** Check the model’s quota in Google AI Studio. A replacement key in the same project shares that quota. If a retry delay appears, wait before trying again.
- **Gemini reports a timeout.** Check which request failed and its HTTP status. A 504 means the server hit its timeout. If the message says “failed or timed out” with a 502, another request error may have triggered the same message. Manual navigation remains available.
