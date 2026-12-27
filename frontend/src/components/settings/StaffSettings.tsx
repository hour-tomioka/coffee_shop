import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { Pencil, Power, UserPlus, X } from "lucide-react";
import {
  createStaff,
  getStaffList,
  removeStaffPhoto,
  updateStaff,
  uploadStaffPhoto,
} from "../../api/staffApi";
import { useAuth } from "../../context/AuthContext";
import type { RoleCode, Staff } from "../../types/staff";
import { getErrorMessage } from "../../utils/getErrorMessage";
import Avatar from "../Avatar";
import PhotoPicker from "./PhotoPicker";
import { Field, FormMessage, Section } from "./SettingsParts";

export default function StaffSettings() {
  const { staff: me, setStaff: setMe } = useAuth();
  const [list, setList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // null = closed, "new" = add form, a staff member = edit form
  const [editing, setEditing] = useState<Staff | "new" | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    getStaffList()
      .then(setList)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  function replace(updated: Staff) {
    setList((rows) => {
      const found = rows.some((row) => row.staff_id === updated.staff_id);
      return found
        ? rows.map((row) => (row.staff_id === updated.staff_id ? updated : row))
        : [updated, ...rows];
    });
  }

  async function toggleActive(person: Staff) {
    setBusyId(person.staff_id);
    setError("");
    try {
      replace(
        await updateStaff(person.staff_id, { is_active: !person.is_active }),
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Section
      title="Staff accounts"
      note="Accounts are never deleted, so old orders keep their cashier. Turn an account off instead."
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <FormMessage error={error} />
        <button
          className="btn ml-auto flex items-center gap-2"
          onClick={() => setEditing("new")}
        >
          <UserPlus size={18} aria-hidden />
          Add staff
        </button>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left">
            <thead>
              <tr className="border-b border-latte/60 text-sm text-espresso/70">
                <th className="pb-2 font-semibold">Name</th>
                <th className="pb-2 font-semibold">Email</th>
                <th className="pb-2 font-semibold">Role</th>
                <th className="pb-2 font-semibold">Status</th>
                <th className="pb-2 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="stagger">
              {list.map((person, index) => {
                const isMe = person.staff_id === me?.staff_id;
                return (
                  <tr
                    key={person.staff_id}
                    className={`border-b border-latte/30 transition-colors last:border-0 hover:bg-cream/60 ${
                      person.is_active ? "" : "opacity-60"
                    }`}
                    style={{ "--i": index } as CSSProperties}
                  >
                    <td className="py-3">
                      <div className="flex items-center gap-3">
                        <Avatar
                          name={person.full_name}
                          photoUrl={person.photo_url}
                          size="sm"
                        />
                        <div>
                          <strong className="block">
                            {person.full_name}
                            {isMe && (
                              <span className="ml-2 text-xs font-normal text-espresso/60">
                                (you)
                              </span>
                            )}
                          </strong>
                          <span className="text-xs text-espresso/60">
                            {person.staff_code}
                            {person.phone && ` · ${person.phone}`}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-sm">{person.email}</td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          person.role.code === "admin"
                            ? "bg-espresso text-white"
                            : "bg-cream text-espresso"
                        }`}
                      >
                        {person.role.name}
                      </span>
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          person.is_active
                            ? "bg-success-light text-success"
                            : "bg-danger/10 text-danger"
                        }`}
                      >
                        {person.is_active ? "Active" : "Off"}
                      </span>
                    </td>
                    <td className="py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          className="btn-icon"
                          onClick={() => setEditing(person)}
                          aria-label={`Edit ${person.full_name}`}
                          title="Edit"
                        >
                          <Pencil size={16} aria-hidden />
                        </button>
                        {!isMe && (
                          <button
                            className={`btn-icon ${
                              person.is_active
                                ? "hover:bg-danger hover:text-white"
                                : ""
                            }`}
                            onClick={() => toggleActive(person)}
                            disabled={busyId === person.staff_id}
                            aria-label={`${person.is_active ? "Turn off" : "Turn on"} ${person.full_name}`}
                            title={person.is_active ? "Turn off" : "Turn on"}
                          >
                            <Power size={16} aria-hidden />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <StaffForm
          person={editing === "new" ? null : editing}
          isMe={editing !== "new" && editing.staff_id === me?.staff_id}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            replace(saved);
            if (saved.staff_id === me?.staff_id) setMe(saved);
            setEditing(null);
          }}
          onPhotoChanged={(saved) => {
            replace(saved);
            if (saved.staff_id === me?.staff_id) setMe(saved);
          }}
        />
      )}
    </Section>
  );
}

function StaffForm({
  person,
  isMe,
  onClose,
  onSaved,
  onPhotoChanged,
}: {
  person: Staff | null;
  isMe: boolean;
  onClose: () => void;
  onSaved: (staff: Staff) => void;
  // The picture saves on its own, without closing the form
  onPhotoChanged: (staff: Staff) => void;
}) {
  const [photoUrl, setPhotoUrl] = useState(person?.photo_url ?? null);
  const [fullName, setFullName] = useState(person?.full_name ?? "");
  const [email, setEmail] = useState(person?.email ?? "");
  const [phone, setPhone] = useState(person?.phone ?? "");
  const [role, setRole] = useState<RoleCode>(person?.role.code ?? "cashier");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const input = {
      full_name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim() || null,
      role,
      ...(password ? { password } : {}),
    };
    try {
      onSaved(
        person
          ? await updateStaff(person.staff_id, input)
          : await createStaff({ ...input, password }),
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-espresso/50 p-4"
      onClick={onClose}
    >
      <form
        className="card w-full max-w-lg animate-rise p-6"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="staff-form-title"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 id="staff-form-title" className="text-xl font-bold">
            {person ? `Edit ${person.full_name}` : "Add staff"}
          </h2>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="grid gap-4">
          {person ? (
            <PhotoPicker
              name={fullName || person.full_name}
              photoUrl={photoUrl}
              upload={(file) => uploadStaffPhoto(person.staff_id, file)}
              remove={() => removeStaffPhoto(person.staff_id)}
              onChanged={(saved) => {
                setPhotoUrl(saved.photo_url);
                onPhotoChanged(saved);
              }}
            />
          ) : (
            <p className="rounded-2xl bg-cream p-3 text-sm">
              You can add a profile picture after the account is made.
            </p>
          )}
          <Field label="Full name">
            <input
              className="input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              maxLength={100}
              autoFocus
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" hint="Used to log in.">
              <input
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                maxLength={150}
              />
            </Field>
            <Field label="Phone">
              <input
                className="input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={20}
                inputMode="tel"
              />
            </Field>
          </div>
          <Field
            label="Role"
            hint={isMe ? "You cannot change your own role." : undefined}
          >
            <select
              className="input"
              value={role}
              onChange={(e) => setRole(e.target.value as RoleCode)}
              disabled={isMe}
            >
              <option value="cashier">Cashier: POS and queue only</option>
              <option value="admin">Admin: everything</option>
            </select>
          </Field>
          <Field
            label={person ? "New password" : "Password"}
            hint={
              person
                ? "Leave empty to keep the current one. Changing it logs them out."
                : "At least 8 characters. Give it to them in person."
            }
          >
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required={!person}
              minLength={8}
              autoComplete="new-password"
            />
          </Field>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <div className="mr-auto">
            <FormMessage error={error} />
          </div>
          <button type="button" className="btn-light" onClick={onClose}>
            Cancel
          </button>
          <button className="btn" disabled={saving}>
            {saving ? "Saving..." : person ? "Save" : "Add staff"}
          </button>
        </div>
      </form>
    </div>
  );
}
