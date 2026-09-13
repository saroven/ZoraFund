<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verify Your Email Address</title>
    <style>
        body {
            margin: 0;
            padding: 0;
            background-color: #f8fafc;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            color: #1e293b;
            -webkit-text-size-adjust: none;
        }
        .container {
            max-width: 580px;
            margin: 40px auto;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.05);
        }
        .header {
            background-color: #0f172a;
            padding: 32px 40px;
            text-align: center;
        }
        .brand-name {
            color: #ffffff;
            font-size: 24px;
            font-weight: 700;
            letter-spacing: -0.5px;
            margin: 0;
        }
        .badge {
            display: inline-block;
            margin-top: 8px;
            padding: 4px 12px;
            background-color: rgba(16, 185, 129, 0.15);
            border: 1px solid rgba(16, 185, 129, 0.3);
            border-radius: 9999px;
            color: #34d399;
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        .content {
            padding: 40px;
        }
        .greeting {
            font-size: 20px;
            font-weight: 600;
            color: #0f172a;
            margin-top: 0;
            margin-bottom: 12px;
        }
        .text {
            font-size: 15px;
            line-height: 1.6;
            color: #475569;
            margin-top: 0;
            margin-bottom: 24px;
        }
        .otp-card {
            background: #0f172a;
            border: 1px solid #1e293b;
            border-radius: 10px;
            padding: 24px;
            text-align: center;
            margin-bottom: 28px;
        }
        .otp-label {
            color: #94a3b8;
            font-size: 12px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            margin-bottom: 8px;
        }
        .otp-code {
            font-family: 'Courier New', Courier, monospace;
            font-size: 36px;
            font-weight: 700;
            letter-spacing: 12px;
            color: #10b981;
            margin: 0;
        }
        .otp-subtext {
            color: #64748b;
            font-size: 12px;
            margin-top: 8px;
            margin-bottom: 0;
        }
        .divider {
            height: 1px;
            background-color: #e2e8f0;
            margin: 32px 0;
        }
        .btn-container {
            text-align: center;
            margin-bottom: 28px;
        }
        .btn {
            display: inline-block;
            background-color: #059669;
            color: #ffffff !important;
            font-size: 15px;
            font-weight: 600;
            text-decoration: none;
            padding: 14px 32px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(5, 150, 105, 0.25);
            transition: all 0.2s ease;
        }
        .footer {
            background-color: #f8fafc;
            border-top: 1px solid #e2e8f0;
            padding: 24px 40px;
            text-align: center;
            font-size: 12px;
            color: #94a3b8;
        }
        .footer a {
            color: #64748b;
            text-decoration: underline;
        }
        .url-fallback {
            word-break: break-all;
            font-size: 12px;
            color: #64748b;
            background: #f1f5f9;
            padding: 12px;
            border-radius: 6px;
            margin-top: 16px;
        }
    </style>
</head>
<body>
    <div class="container">
        <!-- Header -->
        <div class="header">
            <h1 class="brand-name">{{ config('app.name', 'ZoraFund') }}</h1>
            <div class="badge">Email Verification</div>
        </div>

        <!-- Content -->
        <div class="content">
            <h2 class="greeting">Hello {{ $user->name ?? 'Valued User' }},</h2>
            <p class="text">
                Thank you for joining <strong>{{ config('app.name', 'ZoraFund') }}</strong>. To activate your personal wealth account, please verify your email address using either method below.
            </p>

            @if(!empty($otp))
                <!-- OTP Block -->
                <div class="otp-card">
                    <div class="otp-label">Mobile App 6-Digit Code</div>
                    <div class="otp-code">{{ $otp }}</div>
                    <p class="otp-subtext">Enter this code directly inside the mobile app.</p>
                </div>
            @endif

            <!-- Direct Verification Button -->
            <div class="btn-container">
                <a href="{{ $verificationUrl }}" class="btn" target="_blank">
                    Verify Email Address
                </a>
            </div>

            <p class="text" style="font-size: 13px; color: #64748b; text-align: center;">
                Alternatively, click the green button above to verify directly in your desktop or mobile browser.
            </p>

            <div class="divider"></div>

            <p class="text" style="font-size: 12px; color: #94a3b8;">
                If you did not register for an account on {{ config('app.name', 'ZoraFund') }}, no further action is required.
            </p>

            <div class="url-fallback">
                <strong>Button not working?</strong> Copy and paste this link into your browser:<br>
                <a href="{{ $verificationUrl }}" style="color: #059669;">{{ $verificationUrl }}</a>
            </div>
        </div>

        <!-- Footer -->
        <div class="footer">
            &copy; {{ date('Y') }} {{ config('app.name', 'ZoraFund') }}. All rights reserved.<br>
            Secure Wealth Management & Intelligence Platform.
        </div>
    </div>
</body>
</html>
