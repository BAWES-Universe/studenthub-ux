// GitHub reads `::command key=value::message` lines from a job log. Anything that can sit in a path or a message must
// not be able to end the line or start a new command, so line breaks and percent signs are encoded, and in a value
// (a property such as file=) so are colons and commas.
export const annotationData = (s) => String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
export const annotationValue = (s) => annotationData(s).replace(/:/g, '%3A').replace(/,/g, '%2C');
