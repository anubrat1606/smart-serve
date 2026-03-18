/**
 * Report Export Service
 * Implements Requirement 7.6: Export compliance reports in PDF and CSV formats
 * 
 * Provides functionality for:
 * - PDF generation with comprehensive formatting
 * - Enhanced CSV generation with all essential data fields
 * - Report checksum calculation for data integrity
 * - Secure download URL generation with expiration
 */

const PDFDocument = require('pdfkit');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class ReportExportService {
    constructor() {
        // Ensure exports directory exists
        this.exportsDir = path.join(__dirname, '../exports');
        if (!fs.existsSync(this.exportsDir)) {
            fs.mkdirSync(this.exportsDir, { recursive: true });
        }
    }

    /**
     * Calculate checksum for report data integrity verification
     * @param {Object} reportData - Report data to checksum
     * @returns {string} SHA-256 checksum
     */
    calculateChecksum(reportData) {
        const dataString = JSON.stringify({
            reportId: reportData.reportId,
            period: reportData.period,
            startDate: reportData.startDate,
            endDate: reportData.endDate,
            metrics: reportData.metrics
        });
        
        return crypto.createHash('sha256').update(dataString).digest('hex');
    }

    /**
     * Generate secure download URL with expiration
     * @param {string} reportId - Report identifier
     * @param {string} format - File format (pdf or csv)
     * @param {number} expirationHours - Hours until expiration (default: 24)
     * @returns {Object} Download URL and expiration date
     */
    generateSecureDownloadUrl(reportId, format, expirationHours = 24) {
        const expiresAt = new Date(Date.now() + expirationHours * 60 * 60 * 1000);
        const token = crypto.randomBytes(32).toString('hex');
        
        // In production, this would be a signed URL with the token
        // For now, we'll use a simple URL structure
        const downloadUrl = `/api/esg/download/${reportId}/${format}?token=${token}`;
        
        return {
            downloadUrl,
            expiresAt,
            token
        };
    }

    /**
     * Generate PDF report
     * @param {Object} report - ESG Report document
     * @returns {Promise<Buffer>} PDF file buffer
     */
    async generatePDF(report) {
        return new Promise((resolve, reject) => {
            try {
                const doc = new PDFDocument({
                    size: 'A4',
                    margins: { top: 50, bottom: 50, left: 50, right: 50 }
                });

                const chunks = [];
                doc.on('data', chunk => chunks.push(chunk));
                doc.on('end', () => resolve(Buffer.concat(chunks)));
                doc.on('error', reject);

                // Header
                doc.fontSize(24)
                   .font('Helvetica-Bold')
                   .text('ESG Compliance Report', { align: 'center' });
                
                doc.moveDown();
                doc.fontSize(10)
                   .font('Helvetica')
                   .text(`Report ID: ${report.reportId}`, { align: 'center' })
                   .text(`Generated: ${report.generatedAt.toLocaleDateString()}`, { align: 'center' });

                doc.moveDown(2);

                // Report Details Section
                doc.fontSize(14)
                   .font('Helvetica-Bold')
                   .text('Report Details');
                
                doc.moveDown(0.5);
                doc.fontSize(10)
                   .font('Helvetica')
                   .text(`Period: ${report.period.charAt(0).toUpperCase() + report.period.slice(1)}`)
                   .text(`Date Range: ${report.startDate.toLocaleDateString()} - ${report.endDate.toLocaleDateString()}`)
                   .text(`Language: ${report.language.toUpperCase()}`)
                   .text(`Checksum: ${report.checksum}`);

                if (report.filters && Object.keys(report.filters).length > 0) {
                    doc.moveDown(0.5);
                    doc.font('Helvetica-Bold').text('Filters Applied:');
                    doc.font('Helvetica');
                    if (report.filters.region) doc.text(`  Region: ${report.filters.region}`);
                    if (report.filters.institutionType) doc.text(`  Institution Type: ${report.filters.institutionType}`);
                }

                doc.moveDown(2);

                // Environmental Metrics Section
                doc.fontSize(14)
                   .font('Helvetica-Bold')
                   .fillColor('#2E7D32')
                   .text('Environmental Impact');
                
                doc.moveDown(0.5);
                doc.fontSize(10)
                   .font('Helvetica')
                   .fillColor('black');

                const env = report.metrics.environmental;
                this._addMetricRow(doc, 'Total Waste Reduced', `${env.totalWasteReduced.toFixed(2)} kg`);
                this._addMetricRow(doc, 'Carbon Emissions Avoided', `${env.carbonEmissionsAvoided.toFixed(2)} kg CO2e`);
                this._addMetricRow(doc, 'Biogas Energy Generated', `${env.biogasEnergyGenerated.toFixed(2)} kWh`);
                this._addMetricRow(doc, 'Water Saved', `${env.waterSaved.toFixed(2)} liters`);

                doc.moveDown(2);

                // Social Metrics Section
                doc.fontSize(14)
                   .font('Helvetica-Bold')
                   .fillColor('#1976D2')
                   .text('Social Impact');
                
                doc.moveDown(0.5);
                doc.fontSize(10)
                   .font('Helvetica')
                   .fillColor('black');

                const social = report.metrics.social;
                this._addMetricRow(doc, 'Meals Redistributed', social.mealsRedistributed.toString());
                this._addMetricRow(doc, 'People Served', social.peopleServed.toString());
                this._addMetricRow(doc, 'NGO Partnerships', social.ngoPartnerships.toString());
                this._addMetricRow(doc, 'Communities Reached', social.communitiesReached.toString());

                doc.moveDown(2);

                // Governance Metrics Section
                doc.fontSize(14)
                   .font('Helvetica-Bold')
                   .fillColor('#7B1FA2')
                   .text('Governance Metrics');
                
                doc.moveDown(0.5);
                doc.fontSize(10)
                   .font('Helvetica')
                   .fillColor('black');

                const gov = report.metrics.governance;
                this._addMetricRow(doc, 'Compliance Rate', `${gov.complianceRate.toFixed(2)}%`);
                this._addMetricRow(doc, 'Audit Completion', `${gov.auditCompletion.toFixed(2)}%`);
                this._addMetricRow(doc, 'Data Quality Score', `${gov.dataQualityScore.toFixed(2)}/100`);
                this._addMetricRow(doc, 'Average Response Time', `${gov.averageResponseTime.toFixed(2)} hours`);
                this._addMetricRow(doc, 'Issues Resolved', gov.issuesResolved.toString());

                // Compliance Status Section
                if (report.compliance) {
                    doc.moveDown(2);
                    doc.fontSize(14)
                       .font('Helvetica-Bold')
                       .fillColor('#D32F2F')
                       .text('Compliance Status');
                    
                    doc.moveDown(0.5);
                    doc.fontSize(10)
                       .font('Helvetica')
                       .fillColor('black');

                    const statusColor = report.compliance.status === 'compliant' ? '#2E7D32' : 
                                       report.compliance.status === 'warning' ? '#F57C00' : '#D32F2F';
                    
                    doc.fillColor(statusColor)
                       .text(`Status: ${report.compliance.status.toUpperCase()}`)
                       .fillColor('black')
                       .text(`Threshold: ${report.compliance.threshold}%`);

                    if (report.compliance.gaps && report.compliance.gaps.length > 0) {
                        doc.moveDown(0.5);
                        doc.font('Helvetica-Bold').text('Compliance Gaps:');
                        doc.font('Helvetica');
                        
                        report.compliance.gaps.forEach((gap, index) => {
                            if (index < 5) { // Limit to first 5 gaps
                                doc.text(`  • ${gap.category}: ${gap.description} (${gap.severity})`);
                            }
                        });
                    }
                }

                // AI Insights Section
                if (report.aiInsights && report.aiInsights.recommendations && report.aiInsights.recommendations.length > 0) {
                    doc.moveDown(2);
                    doc.fontSize(14)
                       .font('Helvetica-Bold')
                       .fillColor('#FF6F00')
                       .text('AI-Powered Recommendations');
                    
                    doc.moveDown(0.5);
                    doc.fontSize(10)
                       .font('Helvetica')
                       .fillColor('black');

                    report.aiInsights.recommendations.forEach((rec, index) => {
                        if (index < 5) { // Limit to first 5 recommendations
                            doc.text(`  ${index + 1}. ${rec}`);
                            doc.moveDown(0.3);
                        }
                    });
                }

                // Footer
                doc.moveDown(3);
                doc.fontSize(8)
                   .fillColor('gray')
                   .text('This report was generated by SmartServe ESG Reporting System', { align: 'center' })
                   .text(`Checksum: ${report.checksum}`, { align: 'center' })
                   .text('For data integrity verification', { align: 'center' });

                doc.end();
            } catch (error) {
                reject(error);
            }
        });
    }

    /**
     * Helper method to add a metric row to PDF
     * @private
     */
    _addMetricRow(doc, label, value) {
        const y = doc.y;
        doc.text(label, 50, y, { width: 300, continued: false });
        doc.text(value, 350, y, { width: 200, align: 'right' });
        doc.moveDown(0.5);
    }

    /**
     * Generate enhanced CSV report with all essential data fields
     * @param {Object} report - ESG Report document
     * @returns {string} CSV formatted data
     */
    generateCSV(report) {
        const lines = [];
        
        // Header Section
        lines.push('ESG Compliance Report');
        lines.push('');
        lines.push('Report Information');
        lines.push(`Report ID,${report.reportId}`);
        lines.push(`Period,${report.period}`);
        lines.push(`Start Date,${report.startDate.toISOString()}`);
        lines.push(`End Date,${report.endDate.toISOString()}`);
        lines.push(`Generated At,${report.generatedAt.toISOString()}`);
        lines.push(`Language,${report.language}`);
        lines.push(`Checksum,${report.checksum}`);
        
        // Filters Section
        if (report.filters && Object.keys(report.filters).length > 0) {
            lines.push('');
            lines.push('Filters Applied');
            if (report.filters.region) lines.push(`Region,${report.filters.region}`);
            if (report.filters.institutionType) lines.push(`Institution Type,${report.filters.institutionType}`);
            if (report.filters.kitchenIds && report.filters.kitchenIds.length > 0) {
                lines.push(`Kitchen IDs,${report.filters.kitchenIds.join(';')}`);
            }
        }

        lines.push('');
        lines.push('');

        // Environmental Metrics Section
        lines.push('Environmental Impact Metrics');
        lines.push('Metric,Value,Unit');
        const env = report.metrics.environmental;
        lines.push(`Total Waste Reduced,${env.totalWasteReduced},kg`);
        lines.push(`Carbon Emissions Avoided,${env.carbonEmissionsAvoided},kg CO2e`);
        lines.push(`Biogas Energy Generated,${env.biogasEnergyGenerated},kWh`);
        lines.push(`Water Saved,${env.waterSaved},liters`);
        
        // Environmental Breakdown
        if (env.breakdown && env.breakdown.length > 0) {
            lines.push('');
            lines.push('Environmental Breakdown');
            lines.push('Category,Value,Unit');
            env.breakdown.forEach(item => {
                lines.push(`${item.category},${item.value},${item.unit}`);
            });
        }

        lines.push('');
        lines.push('');

        // Social Metrics Section
        lines.push('Social Impact Metrics');
        lines.push('Metric,Value');
        const social = report.metrics.social;
        lines.push(`Meals Redistributed,${social.mealsRedistributed}`);
        lines.push(`People Served,${social.peopleServed}`);
        lines.push(`NGO Partnerships,${social.ngoPartnerships}`);
        lines.push(`Communities Reached,${social.communitiesReached}`);
        
        // Social Breakdown
        if (social.breakdown && social.breakdown.length > 0) {
            lines.push('');
            lines.push('Social Impact Breakdown');
            lines.push('NGO ID,Meals Provided,Region');
            social.breakdown.forEach(item => {
                lines.push(`${item.ngoId || 'N/A'},${item.mealsProvided},${item.region || 'N/A'}`);
            });
        }

        lines.push('');
        lines.push('');

        // Governance Metrics Section
        lines.push('Governance Metrics');
        lines.push('Metric,Value,Unit');
        const gov = report.metrics.governance;
        lines.push(`Compliance Rate,${gov.complianceRate},%`);
        lines.push(`Audit Completion,${gov.auditCompletion},%`);
        lines.push(`Data Quality Score,${gov.dataQualityScore},/100`);
        lines.push(`Average Response Time,${gov.averageResponseTime},hours`);
        lines.push(`Issues Resolved,${gov.issuesResolved},count`);

        lines.push('');
        lines.push('');

        // Compliance Section
        if (report.compliance) {
            lines.push('Compliance Status');
            lines.push('Attribute,Value');
            lines.push(`Status,${report.compliance.status}`);
            lines.push(`Threshold,${report.compliance.threshold}%`);
            
            if (report.compliance.gaps && report.compliance.gaps.length > 0) {
                lines.push('');
                lines.push('Compliance Gaps');
                lines.push('Category,Description,Severity');
                report.compliance.gaps.forEach(gap => {
                    // Escape commas in description
                    const description = gap.description.replace(/,/g, ';');
                    lines.push(`${gap.category},${description},${gap.severity}`);
                });
            }

            if (report.compliance.trends && report.compliance.trends.length > 0) {
                lines.push('');
                lines.push('Compliance Trends');
                lines.push('Period,Compliance Rate,Timestamp');
                report.compliance.trends.forEach(trend => {
                    lines.push(`${trend.period},${trend.complianceRate},${trend.timestamp.toISOString()}`);
                });
            }
        }

        lines.push('');
        lines.push('');

        // AI Insights Section
        if (report.aiInsights) {
            if (report.aiInsights.recommendations && report.aiInsights.recommendations.length > 0) {
                lines.push('AI-Powered Recommendations');
                lines.push('Recommendation');
                report.aiInsights.recommendations.forEach(rec => {
                    // Escape commas and quotes in recommendations
                    const cleanRec = rec.replace(/"/g, '""');
                    lines.push(`"${cleanRec}"`);
                });
            }

            if (report.aiInsights.predictions && report.aiInsights.predictions.length > 0) {
                lines.push('');
                lines.push('AI Predictions');
                lines.push('Metric,Predicted Value,Confidence,Timeframe');
                report.aiInsights.predictions.forEach(pred => {
                    lines.push(`${pred.metric},${pred.predictedValue},${pred.confidence},${pred.timeframe}`);
                });
            }

            if (report.aiInsights.generatedAt) {
                lines.push('');
                lines.push(`AI Insights Generated At,${report.aiInsights.generatedAt.toISOString()}`);
            }
        }

        lines.push('');
        lines.push('');
        lines.push('Data Integrity');
        lines.push(`Checksum,${report.checksum}`);
        lines.push('Note: Verify checksum to ensure data integrity');

        return lines.join('\n');
    }

    /**
     * Save file to exports directory
     * @param {string} filename - File name
     * @param {Buffer|string} data - File data
     * @returns {Promise<string>} File path
     */
    async saveFile(filename, data) {
        const filePath = path.join(this.exportsDir, filename);
        
        return new Promise((resolve, reject) => {
            fs.writeFile(filePath, data, (err) => {
                if (err) reject(err);
                else resolve(filePath);
            });
        });
    }

    /**
     * Clean up old export files (older than 24 hours)
     */
    async cleanupOldFiles() {
        try {
            const files = fs.readdirSync(this.exportsDir);
            const now = Date.now();
            const maxAge = 24 * 60 * 60 * 1000; // 24 hours

            for (const file of files) {
                const filePath = path.join(this.exportsDir, file);
                const stats = fs.statSync(filePath);
                
                if (now - stats.mtimeMs > maxAge) {
                    fs.unlinkSync(filePath);
                }
            }
        } catch (error) {
            console.error('Error cleaning up old export files:', error);
        }
    }
}

module.exports = new ReportExportService();
