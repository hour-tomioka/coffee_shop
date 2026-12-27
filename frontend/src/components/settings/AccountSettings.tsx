import { useState, type FormEvent } from "react";
import { KeyRound, Save } from "lucide-react";
import {
  changeMyPassword,
  removeMyPhoto,
  updateMyProfile,
  uploadMyPhoto,
} from "../../api/accountApi";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../utils/getErrorMessage";
import PhotoPicker from "./PhotoPicker";
import { Field, FormMessage, Section } from "./SettingsParts";

export default function AccountSettings() {
  const { staff, setStaff } = useAuth();

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <div className="xl:col-span-2">
        <Section
          title="Profile picture"
          note="Shows in the menu bar and the staff list."
        >
          <PhotoPicker
            name={staff?.full_name ?? ""}
            photoUrl={staff?.photo_url ?? null}
            upload={uploadMyPhoto}
            remove={removeMyPhoto}
            onChanged={setStaff}
          />
        </Section>
      </div>
      <ProfileForm />
      <PasswordForm />
    </div>
  );
}

function ProfileForm() {
  const { staff, setStaff } = useAuth();
  const [fullName, setFullName] = useState(staff?.full_name ?? "");
  const [phone, setPhone] = useState(staff?.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setSaved("");
    setError("");
    try {
      const updated = await updateMyProfile({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
      });
      setStaff(updated);
      setSaved("Your details were saved.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Section title="My details" note="Your name shows on receipts.">
      <form className="grid gap-4" onSubmit={handleSubmit}>
        <Field label="Full name">
          <input
            className="input"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            maxLength={100}
            autoComplete="name"
          />
        </Field>
        <Field label="Phone">
          <input
            className="input"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={20}
            inputMode="tel"
            autoComplete="tel"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" hint="Ask an admin to change it.">
            <input className="input" value={staff?.email ?? ""} disabled />
          </Field>
          <Field label="Role">
            <input
              className="input"
              value={`${staff?.role.name ?? ""} · ${staff?.staff_code ?? ""}`}
              disabled
            />
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button className="btn flex items-center gap-2" disabled={saving}>
            <Save size={18} aria-hidden />
            {saving ? "Saving..." : "Save details"}
          </button>
          <FormMessage saved={saved} error={error} />
        </div>
      </form>
    </Section>
  );
}

function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaved("");
    setError("");

    if (password !== confirm) {
      setError("The two new passwords are not the same.");
      return;
    }

    setSaving(true);
    try {
      await changeMyPassword({
        current_password: current,
        password,
        password_confirmation: confirm,
      });
      setCurrent("");
      setPassword("");
      setConfirm("");
      setSaved("Password changed. Other devices were logged out.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Section
      title="Change password"
      note="At least 8 characters. You stay logged in on this device."
    >
      <form className="grid gap-4" onSubmit={handleSubmit}>
        <Field label="Current password">
          <input
            className="input"
            type="password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            required
            autoComplete="current-password"
          />
        </Field>
        <Field label="New password">
          <input
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
          />
        </Field>
        <Field label="New password again">
          <input
            className="input"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
          />
        </Field>
        <div className="flex flex-wrap items-center gap-4">
          <button className="btn flex items-center gap-2" disabled={saving}>
            <KeyRound size={18} aria-hidden />
            {saving ? "Changing..." : "Change password"}
          </button>
          <FormMessage saved={saved} error={error} />
        </div>
      </form>
    </Section>
  );
}
