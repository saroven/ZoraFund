<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verify your email address</title>
    <style>
        body {
            margin: 0;
            padding: 0;
            background-color: #f8fafc;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #0f172a;
            -webkit-text-size-adjust: none;
        }
        .wrapper {
            width: 100%;
            background-color: #f8fafc;
            padding: 40px 16px;
        }
        .container {
            max-width: 520px;
            margin: 0 auto;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 40px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.03);
        }
        .brand {
            font-size: 20px;
            font-weight: 700;
            color: #0f172a;
            margin: 0 0 32px 0;
            letter-spacing: -0.02em;
        }
        .title {
            font-size: 22px;
            font-weight: 600;
            color: #0f172a;
            margin: 0 0 12px 0;
            letter-spacing: -0.01em;
        }
        .text {
            font-size: 15px;
            line-height: 1.6;
            color: #475569;
            margin: 0 0 24px 0;
        }
        .otp-box {
            background-color: #f1f5f9;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 20px;
            text-align: center;
            margin-bottom: 24px;
        }
        .otp-label {
            font-size: 12px;
            font-weight: 600;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            margin-bottom: 8px;
        }
        .otp-code {
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 32px;
            font-weight: 700;
            letter-spacing: 8px;
            color: #0f172a;
            margin: 0;
        }
        .btn-container {
            margin-bottom: 28px;
        }
        .btn {
            display: block;
            width: 100%;
            box-sizing: border-box;
            background-color: #0f172a;
            color: #ffffff !important;
            font-size: 14px;
            font-weight: 600;
            text-align: center;
            text-decoration: none;
            padding: 12px 24px;
            border-radius: 8px;
        }
        .subtext {
            font-size: 13px;
            color: #64748b;
            line-height: 1.5;
            margin: 0 0 24px 0;
        }
        .divider {
            height: 1px;
            background-color: #e2e8f0;
            margin: 24px 0;
        }
        .footer {
            font-size: 12px;
            color: #94a3b8;
            line-height: 1.5;
        }
        .url-fallback {
            word-break: break-all;
            font-size: 12px;
            color: #64748b;
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            padding: 12px;
            border-radius: 6px;
            margin-top: 16px;
        }
    </style>
</head>
<body>
    <div class="wrapper">
        <div class="container">
            <div class="brand">{{ config('app.name', 'ZoraFund') }}</div>

            <h1 class="title">Verify your email address</h1>
            
            <p class="text">
                Thanks for creating an account with {{ config('app.name', 'ZoraFund') }}. Please verify your email address using the 6-digit code below or by clicking the button.
            </p>

            @if(!empty($otp))
                <div class="otp-box">
                    <div class="otp-label">Verification Code</div>
                    <div class="otp-code">{{ $otp }}</div>
                </div>
            @endif

            <div class="btn-container">
                <a href="{{ $verificationUrl }}" class="btn" target="_blank">Verify Email Address</a>
            </div>

            <p class="subtext">
                This verification code and link will expire in 60 minutes.
            </p>

            <div class="divider"></div>

            <div class="footer">
                If you didn't create an account with {{ config('app.name', 'ZoraFund') }}, you can safely ignore this email.
            </div>

            <div class="url-fallback">
                If the button doesn't work, copy and paste this URL into your browser:<br>
                <a href="{{ $verificationUrl }}" style="color: #0f172a;">{{ $verificationUrl }}</a>
            </div>
        </div>
    </div>
</body>
</html>
