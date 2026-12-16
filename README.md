# FSSAI Checker

A small website that checks Indian food labels and FSSAI licence numbers, with a draggable AI helper button.

- **Licence number tab**: checks that a number is well-formed (14 digits). It cannot tell if a licence is genuine. Verify on https://foscos.fssai.gov.in/
- **Label checker tab**: paste the label text and see which main items are found or missing.
- **AI helper**: the round button can be dragged anywhere. Click it to chat. The API key stays on the server.

## Run on your computer

```bash
pip install -r requirements.txt
set GROQ_API_KEY=your_key_here        # Windows (use "export" on Mac/Linux)
python app.py
```

Open http://127.0.0.1:5000

Without a key everything works except the AI helper, which shows a friendly "not switched on" message.

## Upload to GitHub

1. Create a new empty repository on GitHub.
2. Upload all files from this folder (or use `git init`, `git add .`, `git commit`, `git push`).
3. Do **not** upload a real `.env` file. It is already in `.gitignore`.

## Deploy on Render

1. On https://render.com choose **New + > Blueprint** and pick your GitHub repo. `render.yaml` sets everything up.
   (Or choose **New + > Web Service**: build command `pip install -r requirements.txt`, start command `gunicorn app:app --workers 1 --threads 4 --timeout 60`.)
2. Open the service > **Environment** and add `GROQ_API_KEY` (get a free key at https://console.groq.com).
3. Deploy. Your site is live at the `onrender.com` link.

Optional: set `GROQ_MODEL` to use a different Groq model. Set `KEEP_AWAKE=0` to turn off the self-ping that stops the free plan from sleeping.

## Files

| File | What it is |
| --- | --- |
| `app.py` | Flask server and `/api/ask` AI endpoint |
| `index.html` | The page |
| `static/style.css` | Design |
| `static/app.js` | Checkers, draggable button, chat |
| `render.yaml` | Render settings |
| `requirements.txt` | Python packages |

Independent tool. Not affiliated with FSSAI. Not legal advice.
