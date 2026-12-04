"use client";

import { startTransition, type FormEvent } from "react";

/**
 * onSubmit handler that dispatches a useActionState action without React's
 * automatic form reset (which `<form action={fn}>` performs after every submit).
 * The reset clears what the user typed and desyncs controlled <select>/<checkbox>
 * fields when the server returns validation errors.
 */
export function submitWithoutReset(dispatch: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  };
}

/**
 * Props for a <form> driven by a useActionState action. `action` makes the form
 * work even if it is submitted before the page has hydrated (a normal POST to the
 * Server Action); once hydrated, `onSubmit` takes over and skips the auto reset.
 */
export function actionFormProps(dispatch: (formData: FormData) => void) {
  return { action: dispatch, onSubmit: submitWithoutReset(dispatch) };
}
