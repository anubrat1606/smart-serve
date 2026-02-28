/**
 * SmartServe Emission Factors Seed Script
 * Populates the database with food-type-specific CO₂e emission factors
 * Based on FAO and UNEP climate studies
 * 
 * Usage: node seed-emission-factors.js
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const EmissionFactor = require('./models/EmissionFactor');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/smartserve';

/**
 * Emission factors data based on FAO Food Wastage Footprint database
 * and UNEP Food Waste Index Report 2021
 * 
 * Values represent kg CO₂e per kg of food waste
 */
const emissionFactorsData = [
    // Meat & Poultry (High emission factors)
    {
        foodType: 'beef',
        factor: 27.0,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'high',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },
    {
        foodType: 'lamb',
        factor: 22.5,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'high',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },
    {
        foodType: 'pork',
        factor: 7.2,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'high',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },
    {
        foodType: 'chicken',
        factor: 4.8,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'high',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },

    // Dairy Products
    {
        foodType: 'cheese',
        factor: 9.8,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'high',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },
    {
        foodType: 'milk',
        factor: 1.9,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'high',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },
    {
        foodType: 'yogurt',
        factor: 2.2,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'medium',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },
    {
        foodType: 'butter',
        factor: 8.9,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'medium',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },

    // Seafood
    {
        foodType: 'fish',
        factor: 5.1,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'medium',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },
    {
        foodType: 'shrimp',
        factor: 11.8,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'medium',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },

    // Grains & Cereals
    {
        foodType: 'rice',
        factor: 2.7,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'high',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },
    {
        foodType: 'wheat',
        factor: 0.8,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'high',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },
    {
        foodType: 'bread',
        factor: 1.2,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'high',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },
    {
        foodType: 'pasta',
        factor: 1.1,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'medium',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },

    // Vegetables
    {
        foodType: 'vegetables',
        factor: 0.5,
        source: 'UNEP Food Waste Index Report 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'high',
        metadata: {
            studyUrl: 'https://www.unep.org/resources/report/unep-food-waste-index-report-2021',
            lastReviewed: new Date('2024-01-15'),
        },
    },
    {
        foodType: 'potatoes',
        factor: 0.3,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'high',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },
    {
        foodType: 'tomatoes',
        factor: 0.7,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'medium',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },

    // Fruits
    {
        foodType: 'fruits',
        factor: 0.6,
        source: 'UNEP Food Waste Index Report 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'high',
        metadata: {
            studyUrl: 'https://www.unep.org/resources/report/unep-food-waste-index-report-2021',
            lastReviewed: new Date('2024-01-15'),
        },
    },
    {
        foodType: 'apples',
        factor: 0.4,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'medium',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },
    {
        foodType: 'bananas',
        factor: 0.5,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'medium',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },

    // Legumes & Nuts
    {
        foodType: 'beans',
        factor: 0.9,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'medium',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },
    {
        foodType: 'lentils',
        factor: 0.9,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'medium',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },
    {
        foodType: 'nuts',
        factor: 1.3,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'medium',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },

    // Eggs
    {
        foodType: 'eggs',
        factor: 4.2,
        source: 'FAO Food Wastage Footprint 2021',
        region: 'global',
        methodology: 'Life cycle assessment including production, processing, and disposal',
        confidence: 'high',
        metadata: {
            studyUrl: 'http://www.fao.org/3/i3347e/i3347e.pdf',
            lastReviewed: new Date('2024-01-15'),
        },
    },

    // Default factor (as specified in requirements)
    {
        foodType: 'default',
        factor: 2.53,
        source: 'FAO/UNEP Global Average',
        region: 'global',
        methodology: 'Weighted average across all food categories',
        confidence: 'medium',
        isDefault: true,
        metadata: {
            studyUrl: 'https://www.unep.org/resources/report/unep-food-waste-index-report-2021',
            lastReviewed: new Date('2024-01-15'),
        },
    },
];

async function seedEmissionFactors() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('✅ Connected to MongoDB');

        console.log('\n🌍 Seeding Emission Factors...');
        console.log('═'.repeat(60));

        // Clear existing emission factors
        const deleteResult = await EmissionFactor.deleteMany({});
        console.log(`🗑️  Cleared ${deleteResult.deletedCount} existing emission factors`);

        // Insert new emission factors
        const insertedFactors = await EmissionFactor.insertMany(emissionFactorsData);
        console.log(`\n✅ Successfully inserted ${insertedFactors.length} emission factors`);

        // Display summary by category
        console.log('\n📊 Emission Factors Summary:');
        console.log('─'.repeat(60));
        
        const categories = {
            'Meat & Poultry': ['beef', 'lamb', 'pork', 'chicken'],
            'Dairy Products': ['cheese', 'milk', 'yogurt', 'butter'],
            'Seafood': ['fish', 'shrimp'],
            'Grains & Cereals': ['rice', 'wheat', 'bread', 'pasta'],
            'Vegetables': ['vegetables', 'potatoes', 'tomatoes'],
            'Fruits': ['fruits', 'apples', 'bananas'],
            'Legumes & Nuts': ['beans', 'lentils', 'nuts'],
            'Eggs': ['eggs'],
            'Default': ['default'],
        };

        for (const [category, foodTypes] of Object.entries(categories)) {
            console.log(`\n${category}:`);
            for (const foodType of foodTypes) {
                const factor = insertedFactors.find(f => f.foodType === foodType);
                if (factor) {
                    const icon = factor.isDefault ? '⭐' : '  ';
                    console.log(`  ${icon} ${foodType.padEnd(15)} ${factor.factor.toFixed(2)} kg CO₂e/kg`);
                }
            }
        }

        console.log('\n' + '═'.repeat(60));
        console.log('🎉 EMISSION FACTORS SEEDED SUCCESSFULLY!');
        console.log('═'.repeat(60));
        console.log(`\n📈 Total food categories: ${insertedFactors.length}`);
        console.log(`⭐ Default factor: 2.53 kg CO₂e/kg (for unspecified food types)`);
        console.log(`📚 Sources: FAO Food Wastage Footprint 2021, UNEP Food Waste Index 2021`);
        console.log('');

        await mongoose.disconnect();
        process.exit(0);
    } catch (error) {
        console.error('❌ Seed failed:', error);
        await mongoose.disconnect();
        process.exit(1);
    }
}

seedEmissionFactors();
