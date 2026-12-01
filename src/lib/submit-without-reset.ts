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
