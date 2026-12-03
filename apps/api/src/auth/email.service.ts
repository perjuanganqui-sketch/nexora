import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import nodemailer = require("nodemailer");

@Injectable()
export class EmailService {
  isConfigured(): boolean {
    return Boolean(
      process.env.SMTP_HOST &&
        process.env.SMTP_PORT &&
        process.env.SMTP_USER &&
        process.env.SMTP_PASSWORD &&
        process.env.SMTP_FROM
    );
  }

  async sendToken(
    email: string,
    subject: string,
    action: "verify-email" | "reset-password",
    token: string
  ): Promise<boolean> {
    if (!this.isConfigured()) {
      if (process.env.NODE_ENV === "production") {
        throw new ServiceUnavailableException("Email delivery is not configured");
      }
      return false;
    }

    const port = Number(process.env.SMTP_PORT);
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD
      }
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: email,
      subject,
      text: `Use this token with POST ${process.env.API_URL ?? "http://localhost:4000"}/api/auth/${action}:\n\n${token}\n\nThis token expires shortly.`
    });
    return true;
  }
}
