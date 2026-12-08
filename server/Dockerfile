# The app's finder on a server (see server.js). Works on Hugging Face Spaces (Docker, free CPU) or any Docker host.
FROM mcr.microsoft.com/playwright:v1.49.1-jammy
WORKDIR /srv
COPY package.json server.js ./
RUN npm install --omit=dev && chown -R pwuser /srv
USER pwuser
ENV PORT=7860 PAGES=2
EXPOSE 7860
CMD ["node", "server.js"]
