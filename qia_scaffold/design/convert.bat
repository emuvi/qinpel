@echo off
rem Generates a Windows multi-resolution icon from the source PNG.
magick scaffold.png -define icon:auto-resize=256,128,64,48,32,16 scaffold.ico