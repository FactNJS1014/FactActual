import { Job, UserProfile } from '../types';
import { formatDateDisplay } from './utils';

export interface EmailPayload {
  to: string;
  toName: string;
  subject: string;
  bodyHtml: string;
  bodyText: string;
  type: string;
}

export function generateJobReminderEmail(job: Job, user: UserProfile): EmailPayload {
  const formattedDate = formatDateDisplay(job.startDate);
  const subject = `[FactActualJob] Job Reminder - ${job.title} (${job.jobNo})`;

  const bodyText = `สวัสดี คุณ ${user.displayName || user.firstName}

คุณมี Job ที่กำหนดในวันพรุ่งนี้

Job No: ${job.jobNo}
Job: ${job.title}
หมวดหมู่งาน: ${job.category}
วันที่: ${formattedDate}
เวลา: ${job.startTime} - ${job.endTime} (${job.timezone || 'Asia/Bangkok'})
สถานที่: ${job.location}
Priority: ${job.priority}
Estimated Time: ${job.estimatedHours} ชั่วโมง

รายละเอียดงาน:
${job.description}

กรุณาตรวจสอบและดำเนินการตามกำหนดการในระบบ FactActualJob
`;

  const bodyHtml = `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
    <div style="background: #1e3a8a; padding: 24px; color: #ffffff;">
      <div style="display: inline-block; background: #3b82f6; color: #ffffff; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px;">Fact Actual Job Alert</div>
      <h1 style="margin: 0; font-size: 20px; font-weight: 600;">Job Reminder Notification</h1>
    </div>
    
    <div style="padding: 24px; color: #1e293b; line-height: 1.6;">
      <p style="font-size: 15px; margin-top: 0;">สวัสดี คุณ <strong>${user.displayName || user.firstName}</strong>,</p>
      <p style="font-size: 14px; color: #475569;">ระบบแจ้งเตือนว่าคุณมี Job ที่กำหนดจะเริ่มปฏิบัติงานในวันพรุ่งนี้ กรุณาเตรียมความพร้อม</p>
      
      <div style="background: #f8fafc; border-left: 4px solid #3b82f6; border-radius: 0 8px 8px 0; padding: 18px; margin: 20px 0;">
        <table style="width: 100%; font-size: 14px; border-collapse: collapse;">
          <tr>
            <td style="padding: 6px 0; color: #64748b; width: 120px;"><strong>Job No:</strong></td>
            <td style="padding: 6px 0; font-weight: 600; color: #1e3a8a;">${job.jobNo}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748b;"><strong>Job Title:</strong></td>
            <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${job.title}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748b;"><strong>Category:</strong></td>
            <td style="padding: 6px 0;">${job.category}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748b;"><strong>Scheduled Date:</strong></td>
            <td style="padding: 6px 0; font-weight: 600;">${formattedDate}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748b;"><strong>Time:</strong></td>
            <td style="padding: 6px 0;">${job.startTime} - ${job.endTime}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748b;"><strong>Location:</strong></td>
            <td style="padding: 6px 0;">${job.location}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748b;"><strong>Priority:</strong></td>
            <td style="padding: 6px 0;"><span style="background: ${job.priority === 'URGENT' ? '#fee2e2' : job.priority === 'HIGH' ? '#fef3c7' : '#e0e7ff'}; color: ${job.priority === 'URGENT' ? '#b91c1c' : job.priority === 'HIGH' ? '#b45309' : '#3730a3'}; padding: 2px 8px; border-radius: 4px; font-weight: 600; font-size: 12px;">${job.priority}</span></td>
          </tr>
        </table>
      </div>

      <div style="background: #ffffff; border: 1px dashed #cbd5e1; border-radius: 8px; padding: 14px; margin-bottom: 24px;">
        <div style="font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 4px;">Job Description</div>
        <div style="font-size: 13px; color: #334155;">${job.description}</div>
      </div>

      <div style="text-align: center; margin: 28px 0;">
        <a href="#/jobs/${job.id}" style="display: inline-block; background: #1e3a8a; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 600; font-size: 14px;">View Job Details & Update Status</a>
      </div>

      <p style="font-size: 12px; color: #94a3b8; margin-bottom: 0; text-align: center;">
        This automated notification is sent by FactActualJob Management System.
      </p>
    </div>
  </div>
  `;

  return {
    to: user.email,
    toName: user.displayName || user.firstName,
    subject,
    bodyHtml,
    bodyText,
    type: 'JOB_REMINDER',
  };
}

export function generateJobAssignedEmail(job: Job, user: UserProfile, assignerName: string): EmailPayload {
  const formattedDate = formatDateDisplay(job.startDate);
  const subject = `[FactActualJob] New Job Assigned - ${job.jobNo}: ${job.title}`;

  const bodyText = `สวัสดี คุณ ${user.displayName || user.firstName}

คุณได้รับมอบหมายงานใหม่โดย ${assignerName}

Job No: ${job.jobNo}
Job: ${job.title}
วันที่: ${formattedDate} (${job.startTime} - ${job.endTime})
สถานที่: ${job.location}
Priority: ${job.priority}

กรุณาตรวจสอบรายละเอียดในระบบ
`;

  const bodyHtml = `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
    <div style="background: #0f766e; padding: 24px; color: #ffffff;">
      <h1 style="margin: 0; font-size: 20px; font-weight: 600;">New Job Assigned</h1>
      <p style="margin: 4px 0 0 0; opacity: 0.9; font-size: 13px;">Assigned by ${assignerName}</p>
    </div>
    <div style="padding: 24px; color: #1e293b;">
      <p>คุณได้รับมอบหมายงานใหม่ <strong>${job.jobNo}: ${job.title}</strong></p>
      <div style="background: #f0fdfa; border: 1px solid #ccfbf1; border-radius: 8px; padding: 16px; margin: 16px 0;">
        <p style="margin: 0 0 8px 0;"><strong>วันเวลา:</strong> ${formattedDate} @ ${job.startTime} - ${job.endTime}</p>
        <p style="margin: 0 0 8px 0;"><strong>สถานที่:</strong> ${job.location}</p>
        <p style="margin: 0;"><strong>Priority:</strong> ${job.priority}</p>
      </div>
      <p style="font-size: 13px; color: #64748b;">${job.description}</p>
    </div>
  </div>
  `;

  return {
    to: user.email,
    toName: user.displayName || user.firstName,
    subject,
    bodyHtml,
    bodyText,
    type: 'JOB_ASSIGNMENT',
  };
}

export function generateJobCompletedEmail(job: Job, user: UserProfile, completedByName: string): EmailPayload {
  const subject = `[FactActualJob] Job Completed - ${job.jobNo}: ${job.title}`;
  const bodyText = `Job ${job.jobNo} (${job.title}) ได้รับการบันทึกว่าเสร็จสมบูรณ์เรียบร้อยแล้วโดย ${completedByName}

Actual Hours: ${job.actualHours || job.estimatedHours} hrs (Estimated: ${job.estimatedHours} hrs)
Completion Note: ${job.completionNote || '-'}
`;

  const bodyHtml = `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
    <div style="background: #047857; padding: 24px; color: #ffffff;">
      <h1 style="margin: 0; font-size: 20px; font-weight: 600;">Job Marked as Completed ✓</h1>
    </div>
    <div style="padding: 24px; color: #1e293b;">
      <p>Job <strong>${job.jobNo}</strong> เสร็จสมบูรณ์แล้ว</p>
      <p><strong>บันทึกเวลาจริง:</strong> ${job.actualHours || job.estimatedHours} ชั่วโมง (ประมาณการ ${job.estimatedHours} ชม.)</p>
      <p><strong>หมายเหตุ:</strong> ${job.completionNote || 'ไม่มีหมายเหตุเพิ่มเติม'}</p>
    </div>
  </div>
  `;

  return {
    to: user.email,
    toName: user.displayName || user.firstName,
    subject,
    bodyHtml,
    bodyText,
    type: 'JOB_COMPLETED',
  };
}
