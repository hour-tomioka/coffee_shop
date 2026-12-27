export interface ShopSettings {
  shop_name: string;
  receipt_footer: string | null;
  wifi_password: string | null;
  khr_per_usd: number;
  bakong_merchant_name: string;
  bakong_merchant_city: string;
  bakong_qr_minutes: number;
}

// Read-only: the Bakong token and account stay in backend/.env
export interface Settings extends ShopSettings {
  khqr: {
    configured: boolean;
    account_hint: string | null;
    test_mode: boolean;
  };
}

export interface BakongTest {
  ok: boolean;
  checks: { name: string; ok: boolean; message: string }[];
}
