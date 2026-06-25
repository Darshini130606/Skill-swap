const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const pool = require('../config/db');

async function generateCertificate({ userId, mentorId, skillId, sessionId }) {
  const [[row]] = await pool.execute(
    `SELECT learner.full_name learner_name, mentor.full_name mentor_name, s.name skill_name
     FROM ss_users learner JOIN ss_users mentor ON mentor.id=? JOIN ss_skills s ON s.id=?
     WHERE learner.id=?`,
    [mentorId, skillId, userId]
  );
  if (!row) throw Object.assign(new Error('Certificate data not found'), { status: 404 });
  const filename = `certificate-${userId}-${Date.now()}.pdf`;
  const output = path.join(__dirname, '..', '..', '..', 'uploads', 'certificates', filename);
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 60 });
  doc.pipe(fs.createWriteStream(output));
  doc.rect(30, 30, 782, 535).lineWidth(2).stroke('#60a5fa');
  doc.fontSize(34).fillColor('#111827').text('SkillSwap Certificate', { align: 'center' });
  doc.moveDown().fontSize(18).fillColor('#374151').text('Awarded to', { align: 'center' });
  doc.fontSize(30).fillColor('#0f172a').text(row.learner_name, { align: 'center' });
  doc.moveDown().fontSize(17).fillColor('#374151').text(`for completing ${row.skill_name} with mentor ${row.mentor_name}`, { align: 'center' });
  doc.moveDown().fontSize(14).text(`Completion Date: ${new Date().toLocaleDateString()}`, { align: 'center' });
  doc.end();
  const relative = `/uploads/certificates/${filename}`;
  const [result] = await pool.execute(
    'INSERT INTO ss_certificates (user_id,mentor_id,skill_id,session_id,file_path,issued_at) VALUES (?,?,?,?,?,NOW())',
    [userId, mentorId, skillId, sessionId || null, relative]
  );
  return { id: result.insertId, file_path: relative };
}

module.exports = { generateCertificate };
