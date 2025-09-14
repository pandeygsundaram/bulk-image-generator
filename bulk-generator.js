const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Install: npm install @google/generative-ai dotenv
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Load prompts from prompts.json file
let PROMPTS = [];

function loadPrompts() {
    try {
        const promptsFile = fs.readFileSync('./prompts.json', 'utf8');
        const promptsData = JSON.parse(promptsFile);
        PROMPTS = promptsData.prompts;
        console.log(`📝 Loaded ${PROMPTS.length} prompts from prompts.json`);
    } catch (error) {
        console.error('❌ Error loading prompts.json:', error.message);
        console.log('💡 Creating default prompts.json file...');
        
        // Create default prompts.json if it doesn't exist
        const defaultPrompts = {
            "prompts": [
                "Make this image more vibrant and colorful with enhanced saturation",
                "Add a futuristic sci-fi aesthetic with neon lights and cyberpunk elements", 
                "Transform this into a minimalist art style with clean lines and simple colors"
            ]
        };
        
        fs.writeFileSync('./prompts.json', JSON.stringify(defaultPrompts, null, 2));
        PROMPTS = defaultPrompts.prompts;
        console.log('✅ Created prompts.json with default prompts');
    }
}

const INPUT_FOLDER = './input_images';
const OUTPUT_FOLDER = './generated_images';
const API_KEY = process.env.GEMINI_API_KEY;

// Create output folder if it doesn't exist
if (!fs.existsSync(OUTPUT_FOLDER)) {
    fs.mkdirSync(OUTPUT_FOLDER, { recursive: true });
}

// Initialize the Gemini AI client
const genAI = new GoogleGenerativeAI(API_KEY);

function fileToBase64(filePath) {
    const fileBuffer = fs.readFileSync(filePath);
    return fileBuffer.toString('base64');
}

function getMimeType(fileName) {
    const ext = path.extname(fileName).toLowerCase();
    const mimeTypes = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.gif': 'image/gif',
        '.webp': 'image/webp',
        '.bmp': 'image/bmp'
    };
    return mimeTypes[ext] || 'image/jpeg';
}

async function generateImageWithPrompt(imagePath, prompt, originalFileName, promptIndex) {
    try {
        console.log(`🎨 Processing "${originalFileName}" with prompt ${promptIndex + 1}...`);
        
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-image-preview" });
        
        const imageBase64 = fileToBase64(imagePath);
        const mimeType = getMimeType(originalFileName);
        
        const imagePart = {
            inlineData: {
                data: imageBase64,
                mimeType: mimeType
            }
        };
        
        const result = await model.generateContent([prompt, imagePart]);
        
        // Process the response
        const response = result.response;
        const candidates = response.candidates;
        
        if (candidates && candidates.length > 0) {
            const parts = candidates[0].content.parts;
            
            for (let i = 0; i < parts.length; i++) {
                const part = parts[i];
                
                if (part.inlineData) {
                    // This is an image - save it
                    const imageData = part.inlineData.data;
                    const buffer = Buffer.from(imageData, 'base64');
                    
                    const fileName = `${path.parse(originalFileName).name}_prompt${promptIndex + 1}_${i}.png`;
                    const outputPath = path.join(OUTPUT_FOLDER, fileName);
                    
                    fs.writeFileSync(outputPath, buffer);
                    console.log(`✅ Generated image: ${fileName}`);
                    
                } else if (part.text) {
                    // This is text description - also save it
                    const textFileName = `${path.parse(originalFileName).name}_prompt${promptIndex + 1}_description.txt`;
                    const textOutputPath = path.join(OUTPUT_FOLDER, textFileName);
                    fs.writeFileSync(textOutputPath, part.text);
                    console.log(`📝 Generated description: ${textFileName}`);
                }
            }
        }
        
        return true;
        
    } catch (error) {
        console.error(`❌ Error generating for ${originalFileName} with prompt ${promptIndex + 1}:`, error.message);
        return false;
    }
}

async function processAllImages() {
    // Load prompts first
    loadPrompts();
    
    if (PROMPTS.length === 0) {
        console.error('❌ No prompts found in prompts.json');
        return;
    }

    if (!API_KEY) {
        console.error('❌ Please set GEMINI_API_KEY in your .env file');
        console.log('💡 Get your API key from: https://aistudio.google.com/app/apikey');
        return;
    }

    if (!fs.existsSync(INPUT_FOLDER)) {
        console.error(`❌ Input folder ${INPUT_FOLDER} doesn't exist`);
        console.log(`💡 Create the folder and add your images: mkdir ${INPUT_FOLDER}`);
        return;
    }

    const imageFiles = fs.readdirSync(INPUT_FOLDER).filter(file => 
        /\.(jpg|jpeg|png|gif|bmp|webp)$/i.test(file)
    );

    if (imageFiles.length === 0) {
        console.log('❌ No image files found in input folder');
        console.log('💡 Add some images (.jpg, .png, .gif, .webp, .bmp) to the input_images folder');
        return;
    }

    console.log(`🚀 Processing ${imageFiles.length} images with ${PROMPTS.length} prompts each...`);
    console.log(`📁 Input folder: ${INPUT_FOLDER}`);
    console.log(`📁 Output folder: ${OUTPUT_FOLDER}\n`);

    let totalProcessed = 0;
    let totalSuccess = 0;

    for (const imageFile of imageFiles) {
        const imagePath = path.join(INPUT_FOLDER, imageFile);
        console.log(`\n📸 Processing: ${imageFile}`);
        
        // Process all prompts for this image
        for (let i = 0; i < PROMPTS.length; i++) {
            console.log(`   🎯 Prompt ${i + 1}: "${PROMPTS[i]}"`);
            
            const success = await generateImageWithPrompt(imagePath, PROMPTS[i], imageFile, i);
            totalProcessed++;
            
            if (success) {
                totalSuccess++;
            }
            
            // Small delay to avoid rate limiting
            if (i < PROMPTS.length - 1) {
                console.log('   ⏳ Waiting 2 seconds...');
                await new Promise(resolve => setTimeout(resolve, 2000));
            }
        }
    }

    console.log('\n🎉 Processing complete!');
    console.log(`📊 Results: ${totalSuccess}/${totalProcessed} generations successful`);
    console.log(`📁 Check the ${OUTPUT_FOLDER} folder for your generated images!`);
    
    if (totalSuccess < totalProcessed) {
        console.log('\n💡 If you had failures, they might be due to:');
        console.log('   - Rate limiting (try adding longer delays)');
        console.log('   - Content policy violations');
        console.log('   - Network issues');
    }
}

// Run the script
console.log('🍌 Nano Banana Image Generator Starting...\n');
processAllImages().catch(console.error);