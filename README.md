# 🍌 Nano Banana Image Generator

Generate variations of your images using Google's AI!

## Setup

1. **Install:**
```bash
npm install @google/generative-ai dotenv
```

2. **Get API Key:**
- Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
- Create API key and copy it

3. **Create `.env` file:**
```
GEMINI_API_KEY=your_api_key_here
```

4. **Create folders and add images:**
```bash
mkdir input_images
```
Put your images in `input_images/` folder

5. **Run:**
```bash
node bulk-generator.js
```

## How it works

- Reads images from `input_images/`
- Uses prompts from `prompts.json` (auto-created)
- Saves generated images to `generated_images/`

## Files

```
├── script.js          # Main script
├── .env               # Your API key
├── prompts.json       # Your prompts
├── input_images/      # Your source images
└── generated_images/  # Generated results
```

## Customize prompts

Edit `prompts.json`:
```json
{
  "prompts": [
    "Make it more colorful",
    "Add sci-fi elements",
    "Make it minimalist"
  ]
}
```

That's it! 🎨