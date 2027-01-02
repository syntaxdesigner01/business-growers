"use client";

import { useState } from "react";

/**
 * The request form. It does not send anything yet (no SMS/email provider is chosen, see docs/list.md):
 * it shows the thank-you card exactly as the approved design does.
 */
export function ContactForm() {
  const [sent, setSent] = useState(false);
  return (
    <form
      className="bg-fbody"
      id="cf"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
      }}
      onReset={() => setSent(false)}
    >
      <h2 className="bg-fh">Open your savings card</h2>
      <p className="bg-lead bg-fl">Fill this form and we go call you.</p>
      <div className="bg-fields">
        <label>First name<input placeholder="e.g. Ngozi" autoComplete="given-name" /></label>
        <label>Middle name (optional)<input placeholder="e.g. Adaeze" autoComplete="additional-name" /></label>
        <label>Surname<input placeholder="e.g. Eze" autoComplete="family-name" /></label>
        <label>Phone number<input placeholder="080…" inputMode="tel" autoComplete="tel" /></label>
        <label>Market or shop<input placeholder="e.g. Mile 12 Market" /></label>
        <label>Daily amount (from ₦200)<input placeholder="₦300" inputMode="numeric" /></label>
        <label className="bg-full">
          How should we reach you?
          <span className="bg-seg">
            <label><input type="radio" name="r" defaultChecked /><i>Call</i></label>
            <label><input type="radio" name="r" /><i>WhatsApp</i></label>
            <label><input type="radio" name="r" /><i>SMS</i></label>
          </span>
        </label>
        <label className="bg-full">Message (optional)<textarea rows={3} placeholder="Tell us where you dey work" /></label>
      </div>
      {!sent && <button className="bg-btn" type="submit">Send my request</button>}
      {sent && (
        <div className="bg-thanks" role="status">
          <b>Thank you! We don receive am.</b>
          <span>A collector go call you within one working day.</span>
          <button className="bg-btn bg-dark" type="reset">Send another request</button>
        </div>
      )}
    </form>
  );
}
