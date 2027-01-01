import put_on

# Build the scaffold in test/development mode and publish it under dist/test/app.
put_on.install("scaffold", put_on.Mode.TEST, put_on.Kind.APP)
