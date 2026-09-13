<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verify Email Address - ZoraFund</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700;800&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,400&display=swap" rel="stylesheet">
    <style>
        body {
            margin: 0;
            padding: 0;
            background-color: #FBFBFA;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #0f172a;
            -webkit-text-size-adjust: none;
        }
        .wrapper {
            width: 100%;
            background-color: #FBFBFA;
            padding: 40px 16px;
        }
        /* Matching Web App GuestLayout Card: border-2 border-slate-900 */
        .container {
            max-width: 520px;
            margin: 0 auto;
            background: #ffffff;
            border: 2px solid #0f172a;
            border-radius: 2px;
            overflow: hidden;
            box-shadow: 0 4px 16px rgba(15, 23, 42, 0.06);
        }
        /* Dark Banner matching ApplicationLogo & GuestLayout header */
        .header {
            background-color: #0f172a;
            padding: 24px 32px;
            text-align: left;
            border-bottom: 1px solid #1e293b;
        }
        .header-logo-table {
            border-collapse: collapse;
        }
        .logo-icon-cell {
            padding-right: 12px;
            vertical-align: middle;
        }
        .logo-icon {
            width: 34px;
            height: 34px;
            background-color: #ffffff;
            color: #0f172a;
            font-family: 'Newsreader', Georgia, serif;
            font-size: 20px;
            font-weight: 700;
            line-height: 34px;
            text-align: center;
            border-radius: 2px;
        }
        .logo-text-cell {
            vertical-align: middle;
        }
        .brand-title {
            color: #ffffff;
            font-family: 'Newsreader', Georgia, serif;
            font-size: 20px;
            font-weight: 700;
            line-height: 1.1;
            margin: 0;
            letter-spacing: -0.01em;
        }
        .brand-subtitle {
            color: #94a3b8;
            font-family: 'JetBrains Mono', ui-monospace, monospace;
            font-size: 9px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.15em;
            margin-top: 3px;
        }
        /* Body Content matching VerifyEmail.tsx */
        .content {
            padding: 36px 32px;
        }
        .page-title {
            font-family: 'Newsreader', Georgia, serif;
            font-size: 26px;
            font-weight: 400;
            color: #0f172a;
            margin: 0 0 12px 0;
            letter-spacing: -0.02em;
        }
        .text {
            font-size: 14px;
            line-height: 1.6;
            color: #475569;
            margin: 0 0 28px 0;
        }
        /* OTP Box matching Web VerifyEmail.tsx Option 1 panel */
        .otp-card {
            background-color: #0f172a;
            border: 1px solid #1e293b;
            border-radius: 2px;
            padding: 24px 20px;
            text-align: center;
            margin-bottom: 28px;
        }
        .otp-label {
            color: #94a3b8;
            font-family: 'JetBrains Mono', ui-monospace, monospace;
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.15em;
            margin-bottom: 14px;
        }
        .otp-digits {
            display: inline-table;
            margin: 0 auto 12px;
            border-spacing: 6px;
        }
        .otp-digit {
            width: 38px;
            height: 46px;
            background: #1e293b;
            border: 1px solid #334155;
            border-radius: 2px;
            color: #10b981;
            font-family: 'JetBrains Mono', ui-monospace, monospace;
            font-size: 24px;
            font-weight: 800;
            line-height: 46px;
            text-align: center;
            display: inline-block;
        }
        .otp-subtext {
            color: #64748b;
            font-family: 'JetBrains Mono', ui-monospace, monospace;
            font-size: 11px;
            margin: 0;
        }
        /* Editorial Primary Button matching Web App PrimaryButton */
        .btn-container {
            text-align: center;
            margin-bottom: 28px;
        }
        .btn {
            display: block;
            width: 100%;
            box-sizing: border-box;
            background-color: #0f172a;
            color: #ffffff !important;
            font-family: 'JetBrains Mono', ui-monospace, monospace;
            font-size: 12px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.12em;
            text-decoration: none;
            padding: 14px 24px;
            border-radius: 2px;
            border: 1px solid #0f172a;
            text-align: center;
        }
        .expiry-note {
            font-family: 'JetBrains Mono', ui-monospace, monospace;
            font-size: 11px;
            color: #64748b;
            text-align: center;
            margin-bottom: 24px;
        }
        .divider {
            height: 1px;
            background-color: #e2e8f0;
            margin: 24px 0;
        }
        .footer {
            background-color: #f8fafc;
            border-top: 1px solid #e2e8f0;
            padding: 24px 32px;
            font-family: 'JetBrains Mono', ui-monospace, monospace;
            font-size: 11px;
            color: #94a3b8;
            line-height: 1.5;
        }
        .url-fallback {
            word-break: break-all;
            font-family: 'JetBrains Mono', ui-monospace, monospace;
            font-size: 11px;
            color: #64748b;
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            padding: 12px;
            border-radius: 2px;
            margin-top: 16px;
        }
    </style>
</head>
<body>
    <div class="wrapper">
        <div class="container">
            <!-- Header matching ApplicationLogo & GuestLayout -->
            <div class="header">
                <table class="header-logo-table" role="presentation">
                    <tr>
                        <td class="logo-icon-cell">
                            <div class="logo-icon">Z</div>
                        </td>
                        <td class="logo-text-cell">
                            <div class="brand-title">{{ config('app.name', 'ZoraFund') }}</div>
                            <div class="brand-subtitle">Personal Wealth Command Center</div>
                        </td>
                    </tr>
                </table>
            </div>

            <!-- Content matching VerifyEmail.tsx -->
            <div class="content">
                <h1 class="page-title">Verify Email Address</h1>

                <p class="text">
                    Before accessing your personal wealth dashboard, please verify your email address by entering the 6-digit verification code in your mobile application or by clicking the button below.
                </p>

                @if(!empty($otp))
                    <!-- Mobile OTP Panel -->
                    <div class="otp-card">
                        <div class="otp-label">Mobile App 6-Digit Code</div>
                        <div class="otp-digits">
                            @foreach(str_split((string)$otp) as $digit)
                                <span class="otp-digit">{{ $digit }}</span>
                            @endforeach
                        </div>
                        <p class="otp-subtext">Enter this code inside the ZoraFund mobile application.</p>
                    </div>
                @endif

                <!-- Direct Verification Button -->
                <div class="btn-container">
                    <a href="{{ $verificationUrl }}" class="btn" target="_blank">
                        VERIFY EMAIL ADDRESS &rarr;
                    </a>
                </div>

                <div class="expiry-note">
                    This verification link and 6-digit code will expire in 60 minutes.
                </div>

                <div class="divider"></div>

                <div class="footer">
                    &copy; {{ date('Y') }} {{ config('app.name', 'ZoraFund') }}. Personal Wealth Command Center.
                </div>

                <div class="url-fallback">
                    If the button doesn't work, copy and paste this URL into your browser:<br>
                    <a href="{{ $verificationUrl }}" style="color: #0f172a; font-weight: bold;">{{ $verificationUrl }}</a>
                </div>
            </div>
        </div>
    </div>
</body>
</html>
